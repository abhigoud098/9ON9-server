import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaModule } from '../prisma';
import { RedisModule } from '../redis';
import { CustomerAuthController } from './auth/auth.controller';
import { CustomerAuthService } from './auth/auth.service';
import { TokensService } from './auth/tokens.service';
import { AuthRateGuard, CustomerJwtGuard } from './auth/guards';
import { ProfileController } from './users/profile.controller';
import { ProfileService } from './users/profile.service';
import { AddressController } from './addresses/address.controller';
import { AddressService } from './addresses/address.service';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('CUSTOMER_JWT_SECRET'),
        signOptions: { algorithm: 'HS256' as const, issuer: '9on9-customer' },
      }),
    }),
  ],
  controllers: [CustomerAuthController],
  providers: [
    CustomerAuthService,
    TokensService,
    CustomerJwtGuard,
    AuthRateGuard,
  ],
  exports: [TokensService, CustomerJwtGuard],
})
export class CustomerAuthModule {}
@Module({
  imports: [PrismaModule, CustomerAuthModule],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class CustomerProfileModule {}
@Module({
  imports: [PrismaModule, CustomerAuthModule],
  controllers: [AddressController],
  providers: [AddressService],
})
export class AddressModule {}
@Module({ imports: [CustomerAuthModule, CustomerProfileModule, AddressModule] })
export class CustomerModule {}
