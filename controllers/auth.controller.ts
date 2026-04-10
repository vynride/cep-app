import mongoose from 'mongoose';
import User from '@/models/user.model';
import { hashPassword, signToken, verifyPassword, validatePhoneNumber, normalizePhoneNumber } from '@/lib/auth';

export interface SignupPayload {
  name: string;
  phone: string;
  password: string;
}

export interface LoginPayload {
  phone: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: {
    id: string;
    name: string;
    phone: string;
  };
}

export interface ControllerResponse<T> {
  data?: T;
  error?: string;
  status: number;
}

export class AuthController {
    static async signup(payload: SignupPayload): Promise<ControllerResponse<AuthResponse>> {
    try {
        const { name, phone, password } = payload;
        if (!name || !phone || !password) {
            return {
            error: 'Name, phone, and password are required',
            status: 400,
            };
        }

        if (!validatePhoneNumber(phone)) {
            return {
            error: 'Invalid phone format. Please provide a valid phone number.',
            status: 400,
            };
        }

        if (password.length < 6) {
            return {
            error: 'Password must be at least 6 characters long',
            status: 400,
            };
        }

        const normalizedPhone = normalizePhoneNumber(phone);
        const existingUser = await User.findOne({ phone: normalizedPhone });
        if (existingUser) {
            return {
            error: 'Phone number already in use',
            status: 409,
            };
        }

        const passwordHash = await hashPassword(password);
        const newUser = new User({
            name: name.trim(),
            phone: normalizedPhone,
            passwordHash,
        });

        await newUser.save();
        const token = signToken(newUser._id.toString());

        return {
            data: {
            message: 'User created successfully',
            token,
            user: {
                id: newUser._id.toString(),
                name: newUser.name,
                phone: newUser.phone,
            },
            },
            status: 201,
        };
    } catch (error) {
        console.error('Signup error:', error);
        if (error instanceof mongoose.Error.ValidationError) {
            return {
                error:
                    'Validation error: ' + Object.values(error.errors).map((e: any) => e.message).join(', '),
                status: 400,
            };
        }
        return {
            error: 'Internal server error',
            status: 500,
        };
    }
}

static async login(payload: LoginPayload): Promise<ControllerResponse<AuthResponse>> {
    try {
      const { phone, password } = payload;

      if (!phone || !password) {
        return {
          error: 'Phone and password are required',
          status: 400,
        };
      }

      if (!validatePhoneNumber(phone)) {
        return {
          error: 'Invalid phone format',
          status: 400,
        };
      }

      const normalizedPhone = normalizePhoneNumber(phone);
      const user = await User.findOne({ phone: normalizedPhone });
      if (!user) {
        return {
          error: 'User not found',
          status: 401,
        };
      }

      const isPasswordValid = await verifyPassword(password, user.passwordHash);
      if (!isPasswordValid) {
        return {
          error: 'Invalid password',
          status: 401,
        };
      }

      const token = signToken(user._id.toString());

      return {
        data: {
          message: 'Login successful',
          token,
          user: {
            id: user._id.toString(),
            name: user.name,
            phone: user.phone,
          },
        },
        status: 200,
      };
    } catch (error) {
      console.error('Login error:', error);

      return {
        error: 'Internal server error',
        status: 500,
      };
    }
  }
}
