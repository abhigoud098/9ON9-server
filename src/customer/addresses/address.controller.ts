import {
  Body,
  Controller,
  Get,
  Delete,
  Post,
  Patch,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/guards';
import { AddressView, CreateAddress, UpdateAddress } from '../dto';
import { Endpoint, Protected } from '../http';
import { AddressService } from './address.service';

@ApiTags('Delivery addresses')
@Controller('api/v1/addresses')
@Protected()
@ApiResponse({ status: 404, description: 'Address not found' })
export class AddressController {
  constructor(private addresses: AddressService) {}
  @Get()
  @Endpoint('List my addresses, default first', AddressView, 200, true)
  list(@CurrentUser() user: { sub: number }) {
    return this.addresses.list(user.sub);
  }
  @Post()
  @Endpoint('Add an address. The first becomes default', AddressView, 201)
  create(@CurrentUser() user: { sub: number }, @Body() input: CreateAddress) {
    return this.addresses.create(user.sub, input);
  }
  @Patch(':id')
  @Endpoint('Edit my address', AddressView)
  update(
    @CurrentUser() user: { sub: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateAddress,
  ) {
    return this.addresses.update(user.sub, id, input);
  }
  @Patch(':id/default')
  @Endpoint('Set my default address', AddressView)
  setDefault(
    @CurrentUser() user: { sub: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.addresses.setDefault(user.sub, id);
  }
  @Delete(':id')
  @Endpoint(
    'Delete an address and promote the oldest remaining address if needed',
    AddressView,
  )
  @ApiResponse({ status: 409, description: 'Address in use' })
  remove(
    @CurrentUser() user: { sub: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.addresses.remove(user.sub, id);
  }
}
