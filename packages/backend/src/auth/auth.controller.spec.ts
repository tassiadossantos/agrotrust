import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    validateUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should call authService.register with provided data', async () => {
      const dto = {
        email: 'new@agrotrust.com',
        password: 'pass123',
        name: 'New User',
        role: 'PRODUTOR' as const,
      };
      const expected = { token: 'jwt-token', user: { id: '1', email: dto.email } };
      mockAuthService.register.mockResolvedValue(expected);

      const result = await controller.register(dto);

      expect(authService.register).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('login', () => {
    it('should call authService.login with credentials', async () => {
      const dto = { email: 'test@agrotrust.com', password: 'pass123' };
      const expected = { token: 'jwt-token', user: { id: '1', email: dto.email } };
      mockAuthService.login.mockResolvedValue(expected);

      const result = await controller.login(dto);

      expect(authService.login).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('getProfile', () => {
    it('should return the user from request', async () => {
      const mockUser = { id: 'user-1', email: 'test@agrotrust.com', name: 'Test', role: 'PRODUTOR' };
      const req = { user: mockUser };
      mockAuthService.validateUser.mockResolvedValue(mockUser);

      const result = await controller.getProfile(req);

      expect(authService.validateUser).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockUser);
    });
  });
});
