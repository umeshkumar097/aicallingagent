import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash, ...profile } = user;
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
    });

    const { passwordHash, ...profile } = updated;
    return profile;
  }

  async getTeam(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true, role: true, teamId: true },
    });
    if (!user) throw new NotFoundException('User not found');

    if (user.teamId) {
      const team = await this.prisma.team.findUnique({
        where: { id: user.teamId },
        include: {
          members: {
            select: {
              id: true, name: true, email: true, phone: true,
              role: true, avatarUrl: true, isActive: true, lastLoginAt: true,
              createdAt: true,
            },
          },
        },
      });
      return team;
    }

    const members = await this.prisma.user.findMany({
      where: {
        organizationId: user.organizationId,
        isActive: true,
      },
      select: {
        id: true, name: true, email: true, phone: true,
        role: true, avatarUrl: true, isActive: true, lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return { id: null, name: 'All Members', members };
  }
}
