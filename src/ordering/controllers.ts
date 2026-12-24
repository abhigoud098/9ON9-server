import {
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Headers,
  HttpCode,
  Injectable,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiResponse, ApiTags } from '@nestjs/swagger';
import { timingSafeEqual } from 'node:crypto';
import { CurrentUser } from '../customer/auth/guards';
import { Endpoint, Protected } from '../customer/http';
import { CatalogId } from '../catalog/query.dto';
import { CartService } from './cart.service';
import { OrdersService } from './orders.service';
import { CheckoutService } from './checkout.service';
import {
  AddItem,
  CartView,
  CheckoutView,
  OrderView,
  PlaceOrder,
  Preview,
  Quantity,
  Simulate,
  StatusView,
} from './dto';

type Customer = { sub: number };

@Controller('api/v1/cart')
@Protected()
@ApiTags('Customer cart')
@ApiResponse({
  status: 409,
  description: 'Unavailable item, quantity limit or restaurant conflict',
})
export class CartController {
  constructor(private carts: CartService) {}
  @Get()
  @Endpoint('Read the cart at current demo prices', CartView)
  read(@CurrentUser() user: Customer) {
    return this.carts.read(user.sub);
  }
  @Post('items')
  @Endpoint(
    'Add to cart or increment quantity. Clear explicitly before switching restaurants.',
    CartView,
    201,
  )
  add(@CurrentUser() user: Customer, @Body() item: AddItem) {
    return this.carts.add(user.sub, item);
  }
  @Patch('items/:id')
  @Endpoint('Set the absolute quantity of a cart line', CartView)
  update(
    @CurrentUser() user: Customer,
    @Param() { id }: CatalogId,
    @Body() item: Quantity,
  ) {
    return this.carts.change(user.sub, id, item.quantity);
  }
  @Delete('items/:id')
  @Endpoint('Remove a cart line by line ID', CartView)
  remove(@CurrentUser() user: Customer, @Param() { id }: CatalogId) {
    return this.carts.change(user.sub, id);
  }
  @Delete()
  @Endpoint('Clear my cart', CartView)
  clear(@CurrentUser() user: Customer) {
    return this.carts.clear(user.sub);
  }
}

@Controller('api/v1/checkout')
@Protected()
@ApiTags('Demo checkout')
export class CheckoutController {
  constructor(private checkout: CheckoutService) {}
  @Post('preview')
  @HttpCode(200)
  @Endpoint(
    'Validate delivery address and recalculate INR prices and demo fee',
    CheckoutView,
  )
  @ApiResponse({
    status: 409,
    description: 'Empty, unavailable or below minimum',
  })
  preview(@CurrentUser() user: Customer, @Body() input: Preview) {
    return this.checkout.preview(user.sub, input.addressId);
  }
}

@Controller('api/v1/orders')
@Protected()
@ApiTags('Demo orders')
@ApiResponse({ status: 404, description: 'Order or address not found' })
@ApiResponse({
  status: 409,
  description: 'Cart, idempotency or order status conflict',
})
export class OrdersController {
  constructor(private orders: OrdersService) {}
  @Post()
  @Endpoint(
    'Place a demo order. No real payments. Reuse the key only for retries.',
    OrderView,
    201,
  )
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: '8-128 characters. Use a fresh UUID per purchase.',
  })
  place(
    @CurrentUser() user: Customer,
    @Body() input: PlaceOrder,
    @Headers('idempotency-key') key: string,
  ) {
    return this.orders.place(user.sub, input, key);
  }
  @Get()
  @Endpoint('All my orders, newest first', OrderView, 200, true)
  list(@CurrentUser() user: Customer) {
    return this.orders.list(user.sub);
  }
  @Get(':id')
  @Endpoint('Get a saved order and snapshots', OrderView)
  detail(@CurrentUser() user: Customer, @Param() { id }: CatalogId) {
    return this.orders.get(user.sub, id);
  }
  @Get(':id/status')
  @Endpoint('Get order progress including simulated events', StatusView)
  status(@CurrentUser() user: Customer, @Param() { id }: CatalogId) {
    return this.orders.status(user.sub, id);
  }
  @Patch(':id/cancel')
  @Endpoint('Cancel a placed or confirmed order', OrderView)
  cancel(@CurrentUser() user: Customer, @Param() { id }: CatalogId) {
    return this.orders.change(user.sub, id, 'CANCELLED', false);
  }
}

export function demoEnabled() {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.APP_ENV !== 'production' &&
    (process.env.DEMO_ORDER_KEY?.length ?? 0) >= 32
  );
}

@Injectable()
export class DemoGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const key = ctx.switchToHttp().getRequest().headers['x-demo-key'];
    if (!demoEnabled() || typeof key !== 'string') return false;
    const expected = Buffer.from(process.env.DEMO_ORDER_KEY!);
    const actual = Buffer.from(key);
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }
}

@Controller('api/v1/demo/orders')
@Protected()
@UseGuards(DemoGuard)
@ApiTags('Development simulation only')
export class DemoController {
  constructor(private orders: OrdersService) {}
  @Patch(':id/status')
  @Endpoint('Simulate the next allowed status for your own order', OrderView)
  @ApiHeader({ name: 'X-Demo-Key', required: true })
  @ApiResponse({
    status: 403,
    description: 'Simulation disabled or missing operator key',
  })
  @ApiResponse({ status: 409, description: 'Invalid transition' })
  simulate(
    @CurrentUser() user: Customer,
    @Param() { id }: CatalogId,
    @Body() input: Simulate,
  ) {
    return this.orders.change(user.sub, id, input.status, true);
  }
}
