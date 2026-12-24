import 'dotenv/config';
import { Module } from '@nestjs/common';
import { CustomerAuthModule } from '../customer/customer.module';
import { PrismaModule } from '../prisma';
import { CartService } from './cart.service';
import { CheckoutService } from './checkout.service';
import { OrdersService } from './orders.service';
import {
  CartController,
  CheckoutController,
  OrdersController,
  DemoController,
  DemoGuard,
  demoEnabled,
} from './controllers';

@Module({
  imports: [CustomerAuthModule, PrismaModule],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}

@Module({
  imports: [CustomerAuthModule, CartModule],
  controllers: [CheckoutController],
  providers: [CheckoutService],
  exports: [CheckoutService],
})
export class CheckoutModule {}

@Module({
  imports: [CustomerAuthModule, PrismaModule, CartModule, CheckoutModule],
  controllers: [OrdersController, ...(demoEnabled() ? [DemoController] : [])],
  providers: [OrdersService, DemoGuard],
})
export class OrdersModule {}
