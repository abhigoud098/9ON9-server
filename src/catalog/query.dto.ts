import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

function Numeric(min: number, max: number, decimal = false) {
  return applyDecorators(
    Transform(({ value }) =>
      typeof value === 'string' && /^\d+(\.\d+)?$/.test(value)
        ? Number(value)
        : value,
    ),
    decimal ? IsNumber() : IsInt(),
    Min(min),
    Max(max),
  );
}
function TextQuery() {
  return applyDecorators(
    IsString(),
    Length(1, 80),
    Transform(({ value }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
  );
}
function Flag() {
  return applyDecorators(
    ApiPropertyOptional({ type: Boolean }),
    IsOptional(),
    IsBoolean(),
    Transform(({ value }) =>
      value === 'true' ? true : value === 'false' ? false : value,
    ),
  );
}
export class CatalogId {
  @ApiProperty({ minimum: 1 }) @Numeric(1, 2147483647) id: number;
}
class Pagination {
  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 100000 })
  @Numeric(1, 100000)
  page = 1;
  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @Numeric(1, 50)
  limit = 10;
}
export class MenuQuery {
  @ApiPropertyOptional({ description: 'Text in the item name or description' })
  @IsOptional()
  @TextQuery()
  q?: string;
  @Flag() vegetarian?: boolean;
  @Flag() available?: boolean;
}
export class RestaurantQuery extends Pagination {
  @ApiPropertyOptional({ description: 'Restaurant name or cuisine' })
  @IsOptional()
  @TextQuery()
  q?: string;
  @ApiPropertyOptional({ example: 'Italian' })
  @IsOptional()
  @TextQuery()
  cuisine?: string;
  @Flag() available?: boolean;
  @ApiPropertyOptional({ minimum: 0, maximum: 5 })
  @IsOptional()
  @Numeric(0, 5, true)
  minRating?: number;
  @ApiPropertyOptional({ enum: ['rating', 'deliveryTime'] })
  @IsIn(['rating', 'deliveryTime'])
  sortBy: 'rating' | 'deliveryTime' = 'rating';
  @ApiPropertyOptional({
    enum: ['asc', 'desc'],
    description: 'Default rating desc, deliveryTime asc',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  direction?: 'asc' | 'desc';
}
export class SearchQuery extends Pagination {
  @ApiProperty({ example: 'chicken' }) @TextQuery() q: string;
  @Flag() vegetarian?: boolean;
  @Flag() available?: boolean;
}
