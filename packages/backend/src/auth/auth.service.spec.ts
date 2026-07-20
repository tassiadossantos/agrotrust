import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { DATABASE_POOL } from '../database/database.module';

describe('AuthService', () => {
  let service: AuthService;
  let mockPool: any;
  let mockJwtService: any;

  const mockUser = {
    id: 'user-1',
    email: 'test@agrotrust.com',
    name: 'Test User',
    role: 'PRODUTOR',
    wallet_address: '0x123',
    password_hash: '',
  };

  beforeEach(async () => {
    mockPool = {
      query: jest.fn(),
    };

    mockJwtService = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DATABASE_POOL, useValue: mockPool },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [] }) // email check
        .mockResolvedValueOnce({ rows: [mockUser] }) // insert user
        .mockResolvedValueOnce({ rows: [] }); // insert produtor

      const result = await service.register({
        email: 'test@agrotrust.com',
        password: 'password123',
        name: 'Test User',
        role: 'PRODUTOR',
      });

      expect(result).toHaveProperty('token', 'mock-jwt-token');
      expect(result.user).toHaveProperty('email', 'test@agrotrust.com');
      expect(mockJwtService.sign).toHaveBeenCalled();
    });

    it('should throw ConflictException if email already exists', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

      await expect(
        service.register({
          email: 'existing@agrotrust.com',
          password: 'password123',
          name: 'Test',
          role: 'PRODUTOR',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create cooperativa record for COOPERATIVA role', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ ...mockUser, role: 'COOPERATIVA' }] })
        .mockResolvedValueOnce({ rows: [] });

      await service.register({
        email: 'coop@agrotrust.com',
        password: 'password123',
        name: 'Coop Test',
        role: 'COOPERATIVA',
        cpfCnpj: '12345678000190',
      });

      expect(mockPool.query).toHaveBeenCalledTimes(3);
      const insertCoopCall = mockPool.query.mock.calls[2][0];
      expect(insertCoopCall).toContain('cooperativas');
    });

    it('should create trader record for TRADER role', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ ...mockUser, role: 'TRADER' }] })
        .mockResolvedValueOnce({ rows: [] });

      await service.register({
        email: 'trader@agrotrust.com',
        password: 'password123',
        name: 'Trader Test',
        role: 'TRADER',
      });

      expect(mockPool.query).toHaveBeenCalledTimes(3);
      const insertTraderCall = mockPool.query.mock.calls[2][0];
      expect(insertTraderCall).toContain('traders');
    });
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      const password = 'password123';
      const passwordHash = service['hashPassword'](password);

      mockPool.query.mockResolvedValueOnce({
        rows: [{ ...mockUser, password_hash: passwordHash }],
      });

      const result = await service.login({
        email: 'test@agrotrust.com',
        password,
      });

      expect(result).toHaveProperty('token', 'mock-jwt-token');
      expect(result.user.email).toBe('test@agrotrust.com');
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] });

      await expect(
        service.login({ email: 'notfound@agrotrust.com', password: 'pass' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is wrong', async () => {
      const correctHash = service['hashPassword']('correctpassword');

      mockPool.query.mockResolvedValueOnce({
        rows: [{ ...mockUser, password_hash: correctHash }],
      });

      await expect(
        service.login({ email: 'test@agrotrust.com', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('validateUser', () => {
    it('should return user if found and active', async () => {
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: mockUser.id, email: mockUser.email, name: mockUser.name, role: mockUser.role }],
      });

      const result = await service.validateUser('user-1');
      expect(result).toBeTruthy();
      expect(result.email).toBe('test@agrotrust.com');
    });

    it('should return null if user not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] });

      const result = await service.validateUser('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('password hashing', () => {
    it('should hash and verify password correctly', () => {
      const password = 'mysecretpassword';
      const hash = service['hashPassword'](password);

      expect(hash).toContain(':');
      expect(service['verifyPassword'](password, hash)).toBe(true);
      expect(service['verifyPassword']('wrongpassword', hash)).toBe(false);
    });

    it('should generate different hashes for same password (salt)', () => {
      const hash1 = service['hashPassword']('password');
      const hash2 = service['hashPassword']('password');

      expect(hash1).not.toBe(hash2);
    });
  });
});
