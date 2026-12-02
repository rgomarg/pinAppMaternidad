import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

jest.mock('prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }), { virtual: true });

// mapped-types se publica como ESM y este Jest no lo carga; aquí solo hace falta que PartialType devuelva una clase
jest.mock('@nestjs/mapped-types', () => ({ PartialType: () => class {} }));

describe('UserController', () => {
  let controller: UserController;
  const userService = { upgradeToPro: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: userService }],
    }).compile();

    controller = module.get<UserController>(UserController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('upgradeToPro delega en el servicio con el id numérico', async () => {
    userService.upgradeToPro.mockResolvedValue({ id: 4, role: 'PRO' });

    await expect(controller.upgradeToPro(4)).resolves.toEqual({ id: 4, role: 'PRO' });
    expect(userService.upgradeToPro).toHaveBeenCalledWith(4);
  });
});
