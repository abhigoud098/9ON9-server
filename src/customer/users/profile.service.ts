import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma';
import { UpdateProfile } from '../dto';

export function profileFields({ name, phone }: UpdateProfile) {
  return {
    firstname: name,
    lastname: name === undefined ? undefined : '',
    mobile: phone,
  };
}
const select = { id: true, firstname: true, lastname: true, mobile: true };
function view(user: {
  id: number;
  firstname: string;
  lastname: string;
  mobile: string | null;
}) {
  return {
    id: user.id,
    name: [user.firstname, user.lastname].join(' ').trim(),
    phone: user.mobile,
  };
}
@Injectable()
export class ProfileService {
  constructor(private db: PrismaService) {}
  async get(id: number) {
    return view(
      await this.db.user.findUniqueOrThrow({ where: { id }, select }),
    );
  }
  async update(id: number, input: UpdateProfile) {
    if (!input.phone && !input.name)
      throw new BadRequestException('Provide a name or phone');
    return view(
      await this.db.user.update({
        where: { id },
        data: profileFields(input),
        select,
      }),
    );
  }
}
