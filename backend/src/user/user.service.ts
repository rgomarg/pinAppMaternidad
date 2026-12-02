import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'prisma/prisma.service';

// Campos del perfil que se devuelven al actualizar a un usuario
const PROFILE_SELECT = {
  id: true,
  email: true,
  name: true,
  surname: true,
  phone: true,
  avatarUrl: true,
  profileRole: true,
  role: true,
  notifyMedicine: true,
  notifyAppointments: true,
  notifyForum: true,
} as const;

@Injectable()
export class UserService {
  constructor (private readonly prisma: PrismaService) {}

  create(createUserDto: CreateUserDto) {        
    return 'This action adds a new user';
  }

  // Selector de perfiles: los usuarios solo del foro no se ofrecen
  findAll() {
    return this.prisma.user.findMany({ where: { isForumOnly: false } });
  }

  findOne(id: number) {
    return this.prisma.user.findUnique({
      where: {id:id},
      include:{
        children: {
          include: {
            measurements: {
              orderBy: { date: 'desc' },
              take: 20
            }
          }
        }
      }
    })
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) {
      throw new NotFoundException(`No user with id ${id} found`);
    }

    return this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      select: PROFILE_SELECT,
    });
  }

  // Pasa a un usuario del plan gratuito (USER) a PRO. No hay pasarela de pago todavía.
  // 404 si no existe, 403 si está bloqueado, 409 si ya es PRO o ADMIN.
  async upgradeToPro(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { role: true, blockedAt: true },
    });
    if (!user) {
      throw new NotFoundException(`No user with id ${id} found`);
    }
    if (user.blockedAt) {
      throw new ForbiddenException('Este usuario está bloqueado y no puede cambiar de plan');
    }
    if (user.role !== Role.USER) {
      throw new ConflictException(
        user.role === Role.PRO ? 'El usuario ya tiene el plan PRO' : 'Un administrador no puede cambiar a plan PRO',
      );
    }

    return this.prisma.user.update({
      where: { id },
      data: { role: Role.PRO },
      select: PROFILE_SELECT,
    });
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
