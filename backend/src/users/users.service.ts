import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  findByEmail(email: string, withPassword = false) {
    const query = this.userModel.findOne({ email: email.toLowerCase().trim() });
    return withPassword ? query.select('+password').exec() : query.exec();
  }

  findById(id: string) {
    return this.userModel.findById(id).exec();
  }

  create(data: { nombre: string; email: string; password: string }) {
    return this.userModel.create(data);
  }
}
