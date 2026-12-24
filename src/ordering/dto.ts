import { ApiProperty as Field } from '@nestjs/swagger';
import {
  IsBoolean,
  ValidateIf,
  IsEnum,
  IsInt,
  Max,
  Min,
} from 'class-validator';
import {
  DemoPayment,
  OrderStatus,
  PaymentStatus,
} from '../generated/prisma/client';

export class Quantity {
  @Field({ minimum: 1, maximum: 999 })
  @IsInt()
  @Min(1)
  @Max(999)
  quantity: number;
}
export class AddItem extends Quantity {
  @Field() @IsInt() @Min(1) @Max(2147483647) menuItemId: number;
}
export class Preview {
  @Field() @IsInt() @Min(1) @Max(2147483647) addressId: number;
}
export class PlaceOrder extends Preview {
  @Field({
    required: false,
    description: 'Simulate a failed ONLINE payment and keep the cart',
  })
  @ValidateIf((_, v) => v !== undefined)
  @IsBoolean()
  simulateFailure?: boolean;
  @Field({
    enum: DemoPayment,
    description: 'Simulation only. No money is collected.',
  })
  @IsEnum(DemoPayment)
  paymentMethod: DemoPayment;
}
export class Simulate {
  @Field({ enum: OrderStatus }) @IsEnum(OrderStatus) status: OrderStatus;
}
class Line {
  @Field() id: number;
  @Field() menuItemId: number;
  @Field() name: string;
  @Field() unitPrice: string;
  @Field() quantity: number;
  @Field() subtotal: string;
}
class CartLine extends Line {
  @Field() isOrderable: boolean;
}
class Summary {
  @Field({ example: 'INR' }) currency: string;
  @Field({ example: true }) demo: boolean;
  @Field() subtotal: string;
  @Field() deliveryFee: string;
  @Field() total: string;
}
export class CartView extends Summary {
  @Field({ nullable: true }) restaurantId: number;
  @Field() minimumOrder: string;
  @Field({ type: [CartLine] }) items: CartLine[];
}
export class CheckoutView extends CartView {
  @Field() deliveryAddress: object;
}
class EventView {
  @Field({ enum: OrderStatus }) status: OrderStatus;
  @Field() createdAt: Date;
  @Field() simulated: boolean;
}
export class StatusView {
  @Field() id: number;
  @Field() orderNumber: string;
  @Field({ enum: OrderStatus }) status: OrderStatus;
  @Field({ type: [EventView] }) history: EventView[];
  @Field() demo: boolean;
}
export class OrderView extends StatusView {
  @Field() restaurantId: number;
  @Field() createdAt: Date;
  @Field() deliveryAddress: object;
  @Field() currency: string;
  @Field() subtotal: string;
  @Field() deliveryFee: string;
  @Field() total: string;
  @Field({ enum: DemoPayment }) paymentMethod: DemoPayment;
  @Field({ enum: ['PENDING', 'PAID', 'FAILED'] }) paymentStatus: PaymentStatus;
  @Field({ type: [Line] }) items: Line[];
}
