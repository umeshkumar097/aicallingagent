import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { parse } from 'csv-parse/sync';

@Injectable()
export class ParseCsvPipe implements PipeTransform {
  transform(file: Express.Multer.File): Record<string, string>[] {
    if (!file) throw new BadRequestException('CSV file is required');
    if (!file.originalname.endsWith('.csv')) {
      throw new BadRequestException('Only CSV files are supported');
    }

    try {
      const content = file.buffer.toString('utf-8');
      const records = parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      });

      if (!records || records.length === 0) {
        throw new BadRequestException('CSV file is empty');
      }

      return records;
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(`Failed to parse CSV: ${err.message}`);
    }
  }
}
