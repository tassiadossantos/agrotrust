import { Inject, Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Pool } from 'pg';
import * as crypto from 'crypto';
import { DATABASE_POOL } from '../database/database.module';

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
  role: 'PRODUTOR' | 'COOPERATIVA' | 'TRADER' | 'EXPORTADOR' | 'LABORATORIO' | 'AUDITOR';
  walletAddress?: string;
  cpfCnpj?: string;
  phone?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE_POOL) private pool: Pool,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Check if email already exists
    const existingUser = await this.pool.query(
      'SELECT id FROM users WHERE email = $1',
      [dto.email],
    );

    if (existingUser.rows.length > 0) {
      throw new ConflictException('Email ja cadastrado');
    }

    // Hash password
    const passwordHash = this.hashPassword(dto.password);

    // Create user
    const result = await this.pool.query(
      `INSERT INTO users (email, password_hash, name, role, wallet_address, cpf_cnpj, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, name, role, wallet_address, created_at`,
      [
        dto.email,
        passwordHash,
        dto.name,
        dto.role,
        dto.walletAddress || null,
        dto.cpfCnpj || null,
        dto.phone || null,
      ],
    );

    const user = result.rows[0];

    // Create role-specific record
    if (dto.role === 'PRODUTOR') {
      await this.pool.query(
        `INSERT INTO produtores (user_id, nome_fazenda) VALUES ($1, $2)`,
        [user.id, dto.name],
      );
    } else if (dto.role === 'COOPERATIVA') {
      await this.pool.query(
        `INSERT INTO cooperativas (user_id, razao_social, cnpj) VALUES ($1, $2, $3)`,
        [user.id, dto.name, dto.cpfCnpj || ''],
      );
    } else if (dto.role === 'TRADER') {
      await this.pool.query(
        `INSERT INTO traders (user_id, razao_social, cnpj) VALUES ($1, $2, $3)`,
        [user.id, dto.name, dto.cpfCnpj || ''],
      );
    }

    // Generate JWT
    const token = this.generateToken(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        walletAddress: user.wallet_address,
      },
      token,
    };
  }

  async login(dto: LoginDto) {
    // Find user
    const result = await this.pool.query(
      'SELECT * FROM users WHERE email = $1',
      [dto.email],
    );

    if (result.rows.length === 0) {
      throw new UnauthorizedException('Credenciais invalidas');
    }

    const user = result.rows[0];

    // Verify password
    if (!this.verifyPassword(dto.password, user.password_hash)) {
      throw new UnauthorizedException('Credenciais invalidas');
    }

    // Generate JWT
    const token = this.generateToken(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        walletAddress: user.wallet_address,
      },
      token,
    };
  }

  async validateUser(userId: string) {
    const result = await this.pool.query(
      'SELECT id, email, name, role, wallet_address FROM users WHERE id = $1 AND is_active = true',
      [userId],
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  private generateToken(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return this.jwtService.sign(payload);
  }

  private hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto
      .pbkdf2Sync(password, salt, 100000, 64, 'sha512')
      .toString('hex');
    return `${salt}:${hash}`;
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    const [salt, hash] = storedHash.split(':');
    const verifyHash = crypto
      .pbkdf2Sync(password, salt, 100000, 64, 'sha512')
      .toString('hex');
    return hash === verifyHash;
  }
}
