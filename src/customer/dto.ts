import { applyDecorators } from '@nestjs/common';
import { ApiProperty, PartialType, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsString,
  Length,
  Matches,
  IsJWT,
  IsNumber,
  Max,
  Min,
  ValidateIf,
  MaxLength,
} from 'class-validator';

function Text(max: number, required = true) {
  return applyDecorators(
    ApiProperty({ type: String, required, maxLength: max }),
    Transform(({ value }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    IsString(),
    Length(1, max),
  );
}
function Phone() {
  return applyDecorators(
    ApiProperty({ example: '+919876543210' }),
    Transform(({ value }) =>
      typeof value === 'string' ? value.trim().replace(/^\+/, '') : value,
    ),
    Matches(/^[1-9]\d{9,14}$/),
  );
}
export class ProfileInput {
  @Text(100) name: string;
  @Phone() phone: string;
}
export class UpdateProfile extends PartialType(ProfileInput, {
  skipNullProperties: false,
}) {}
export class Login extends PickType(ProfileInput, ['phone'] as const) {
  @ApiProperty({
    format: 'password',
    minLength: 8,
    description: 'Maximum 72 UTF-8 bytes',
  })
  @IsString()
  @Length(8, 72)
  password: string;
}
export class Register extends Login {
  @Text(100) name: string;
}
export class Refresh {
  @ApiProperty() @IsJWT() @MaxLength(2048) refreshToken: string;
}
function Coordinate(limit: number) {
  return applyDecorators(
    ApiProperty({
      type: Number,
      required: false,
      minimum: -limit,
      maximum: limit,
    }),
    ValidateIf((_, v) => v !== undefined),
    IsNumber(),
    Min(-limit),
    Max(limit),
  );
}
export class CreateAddress extends ProfileInput {
  @Text(250) addressLine: string;
  @Text(150, false) @ValidateIf((_, v) => v !== undefined) landmark?: string;
  @Text(80) city: string;
  @Text(80) state: string;
  @ApiProperty({ example: '560001' }) @Matches(/^\d{5,10}$/) pincode: string;
  @Text(40) label: string;
  @Coordinate(90) latitude?: number;
  @Coordinate(180) longitude?: number;
}
export class UpdateAddress extends PartialType(CreateAddress, {
  skipNullProperties: false,
}) {}
export class Profile extends ProfileInput {
  @ApiProperty() id: number;
}
export class AddressView extends CreateAddress {
  @ApiProperty() id: number;
  @ApiProperty() isDefault: boolean;
}
export class Tokens {
  @ApiProperty() accessToken: string;
  @ApiProperty() refreshToken: string;
}
