import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcryptjs';

const otpStore = new Map<string, { otp: string; expiresAt: number }>();

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly otpExpiryMs = 5 * 60 * 1000;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async sendOtp(phone: string): Promise<{ message: string; otp?: string }> {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    otpStore.set(phone, {
      otp,
      expiresAt: Date.now() + this.otpExpiryMs,
    });

    this.logger.log(`OTP for ${phone}: ${otp}`);

    try {
      await this.prisma.loginAttempt.create({
        data: { phone, success: true },
      });
    } catch {}

    return {
      message: 'OTP sent successfully',
      otp: this.configService.get('NODE_ENV') !== 'production' ? otp : undefined,
    };
  }

  async verifyOtp(phone: string, otp: string) {
    const record = otpStore.get(phone);

    if (!record) {
      throw new BadRequestException('No OTP requested for this phone number');
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(phone);
      throw new BadRequestException('OTP has expired. Please request a new one');
    }

    if (record.otp !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    otpStore.delete(phone);

    let user = await this.prisma.user.findUnique({ where: { phone } });

    if (!user) {
      let org = await this.prisma.organization.findFirst({ where: { name: 'Default' } });
      if (!org) {
        org = await this.prisma.organization.create({
          data: { name: 'Default', companyName: phone },
        });
      }

      user = await this.prisma.user.create({
        data: {
          phone,
          name: `User-${phone.slice(-4)}`,
          role: 'AGENT',
          organizationId: org.id,
          isActive: true,
        },
      });

      const existingSub = await this.prisma.subscription.findUnique({
        where: { organizationId: org.id },
      });
      if (!existingSub) {
        await this.prisma.subscription.create({
          data: {
            organizationId: org.id,
            planType: 'STARTER',
            status: 'TRIAL',
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        });
      }
    }

    const tokens = await this.generateTokens(user);
    await this.createSession(user.id, tokens.accessToken);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async googleLogin(googleToken: string) {
    const googleClientId = this.configService.get<string>('google.clientId');
    if (!googleClientId) throw new BadRequestException('Google login not configured');

    let payload: any;
    try {
      const response = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${googleToken}`,
      );
      if (!response.ok) throw new Error('Invalid Google token');
      payload = await response.json();
    } catch {
      throw new UnauthorizedException('Invalid Google token');
    }

    if (payload.aud !== googleClientId) {
      throw new UnauthorizedException('Token audience mismatch');
    }

    const email = payload.email;
    if (!email) throw new UnauthorizedException('Email required from Google');

    let user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      let org = await this.prisma.organization.findFirst({ where: { name: 'Default' } });
      if (!org) {
        org = await this.prisma.organization.create({
          data: { name: 'Default', companyName: email },
        });
      }

      user = await this.prisma.user.create({
        data: {
          email,
          name: payload.name || email.split('@')[0],
          googleId: payload.sub,
          role: 'AGENT',
          organizationId: org.id,
          isActive: true,
        },
      });

      const existingSub = await this.prisma.subscription.findUnique({
        where: { organizationId: org.id },
      });
      if (!existingSub) {
        await this.prisma.subscription.create({
          data: {
            organizationId: org.id,
            planType: 'STARTER',
            status: 'TRIAL',
          },
        });
      }
    } else {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { googleId: payload.sub, lastLoginAt: new Date() },
      });
    }

    const tokens = await this.generateTokens(user);
    await this.createSession(user.id, tokens.accessToken);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async register(dto: { email: string; password: string; phone: string; name?: string }) {
    const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingEmail) throw new ConflictException('Email already registered');

    const normalizedPhone = dto.phone.startsWith('+91') ? dto.phone : `+91${dto.phone.replace(/\D/g, '')}`;
    const existingPhone = await this.prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (existingPhone) throw new ConflictException('Phone number already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    let org = await this.prisma.organization.findFirst({ where: { name: 'Default' } });
    if (!org) {
      org = await this.prisma.organization.create({
        data: { name: 'Default', companyName: dto.email },
      });
    }

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: normalizedPhone,
        passwordHash,
        name: dto.name || dto.email.split('@')[0],
        role: 'AGENT',
        organizationId: org.id,
        isActive: true,
      },
    });

    const existingSub = await this.prisma.subscription.findUnique({
      where: { organizationId: org.id },
    });
    if (!existingSub) {
      await this.prisma.subscription.create({
        data: {
          organizationId: org.id,
          planType: 'STARTER',
          status: 'TRIAL',
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });
    }

    const tokens = await this.generateTokens(user);
    await this.createSession(user.id, tokens.accessToken);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async emailLogin(dto: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.generateTokens(user);
    await this.createSession(user.id, tokens.accessToken);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('jwt.secret'),
      });

      const session = await this.prisma.session.findUnique({
        where: { token: refreshToken },
      });
      if (!session || !session.isActive) {
        throw new UnauthorizedException('Session invalid or expired');
      }

      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user || !user.isActive) {
        throw new UnauthorizedException('User not found or inactive');
      }

      const tokens = await this.generateTokens(user);
      await this.prisma.session.update({
        where: { id: session.id },
        data: { token: tokens.accessToken, lastUsedAt: new Date() },
      });

      return { user: this.sanitizeUser(user), ...tokens };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string, token: string) {
    await this.prisma.session.updateMany({
      where: { userId, token, isActive: true },
      data: { isActive: false },
    });
    return { message: 'Logged out successfully' };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return this.sanitizeUser(user);
  }

  private async generateTokens(user: any) {
    const payload = { sub: user.id, phone: user.phone, orgId: user.organizationId };
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<string>('jwt.expiration') || '7d',
    });
    const refreshToken = uuidv4();
    return { accessToken, refreshToken };
  }

  private async createSession(userId: string, token: string) {
    await this.prisma.session.create({
      data: {
        userId,
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
    });
  }

  async devLogin(phone: string, name?: string) {
    if (!phone) {
      throw new BadRequestException('Phone number is required');
    }
    const normalizedPhone = phone.startsWith('+91') ? phone : `+91${phone.replace(/\D/g, '')}`;

    let user = await this.prisma.user.findUnique({
      where: { phone: normalizedPhone },
      include: { organization: true },
    });

    if (!user) {
      const org = await this.prisma.organization.create({
        data: {
          name: name ? `${name}'s Organization` : 'Test Organization',
          companyName: 'Test Business',
          phone: normalizedPhone,
        },
      });

      const existingSub = await this.prisma.subscription.findUnique({
        where: { organizationId: org.id },
      });
      if (!existingSub) {
        await this.prisma.subscription.create({
          data: {
            organizationId: org.id,
            planType: 'GROWTH',
            status: 'ACTIVE',
            aiMinutesLimit: 500,
            whatsappMessagesLimit: 5000,
            teamMembersLimit: 15,
            leadsLimit: 5000,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        });
      }

      user = await this.prisma.user.create({
        data: {
          phone: normalizedPhone,
          name: name || 'Test User',
          role: 'ADMIN',
          organizationId: org.id,
        },
        include: { organization: true },
      });
    }

    const token = this.jwtService.sign({
      sub: user.id,
      phone: user.phone,
      role: user.role,
      orgId: user.organizationId,
    });

    const session = await this.prisma.session.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        deviceInfo: 'Dev Login',
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      message: 'Dev login successful',
      data: {
        token,
        user: this.sanitizeUser(user),
      },
    };
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
