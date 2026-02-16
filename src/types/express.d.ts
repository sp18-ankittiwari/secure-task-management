import { UserAttributes } from "../../models/user"; 

declare global {
  namespace Express {
    export interface Request {
      user?: UserAttributes & { id: number; role: string };
    }
  }
}
