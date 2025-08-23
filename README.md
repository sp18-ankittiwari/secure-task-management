# Secure Task Management System

A comprehensive, secure task management system built with Node.js, Express, TypeScript, and Sequelize, featuring JWT authentication, Role-Based Access Control (RBAC), Attribute-Based Access Control (ABAC), comprehensive logging, and extensive testing.

## Features

### Authentication & Security

- **JWT-based Authentication**: Secure token-based authentication with configurable expiration
- **Password Hashing**: Bcrypt with configurable rounds for secure password storage
- **CORS Support**: Cross-origin resource sharing enabled

### Role-Based Access Control (RBAC)

- **User Roles**: Admin, Manager, Employee
- **Admin**: Full system access, can create users, manage roles, access all tasks
- **Manager**: Can create, update, delete tasks, assign high priority tasks, view all tasks
- **Employee**: Can only view and update their assigned tasks

### Attribute-Based Access Control (ABAC)

- **Task Priority Control**: Only Manager and Admin can assign high priority tasks
- **Task Ownership**: Employees can only access tasks assigned to them
- **Dynamic Permission Checking**: Context-aware access control based on user attributes

### Task Management

- **CRUD Operations**: Create, Read, Update, Delete tasks
- **Priority Levels**: Low, Medium, High (with role-based restrictions)
- **User Assignment**: Tasks can be assigned to specific users
- **Audit Trail**: Track who created and modified tasks

### Comprehensive Logging

- **Request Logging**: Log all incoming requests with metadata
- **Response Logging**: Log response completion with duration
- **Error Logging**: Separate error logs with stack traces
- **Structured Logging**: JSON format with timestamps
- **File Rotation**: Automatic log file rotation and management

### Testing

- **Unit Tests**: Comprehensive test coverage for all components
- **Jest Framework**: Modern testing framework with TypeScript support
- **Mocking**: Proper mocking of external dependencies
- **Test Coverage**: Detailed coverage reporting

## Architecture

```
src/
├── auth/           # Authentication controllers and routes
├── middlewares/    # RBAC, ABAC, and logging middleware
├── tasks/          # Task management controllers and routes
├── users/          # User management controllers and routes
├── utils/          # Utilities (logger, environment, roles)
├── app.ts          # Main application setup
└── server.ts       # Server entry point

models/             # Sequelize database models
migrations/         # Database schema migrations
seeders/            # Initial data seeding
__tests__/          # Comprehensive test suite
logs/               # Application logs (auto-created)
```

## Environment Configuration

### Required Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Application Environment
NODE_ENV=development
PORT=5000

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
ACCESS_TTL=1h

# Password Security
BCRYPT_ROUNDS=10

# Logging
LOG_LEVEL=info

# Database Configuration
# Development and Test environments use config/config.json
# Production uses DATABASE_URL environment variable
DATABASE_URL=postgresql://username:password@host:port/database

# Optional: Override database config for development
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=secure_task_db
DB_USERNAME=postgres
DB_PASSWORD=admin
DB_DIALECT=postgres

# Security
CORS_ORIGIN=http://localhost:3000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging Configuration
LOG_MAX_SIZE=5242880
LOG_MAX_FILES=5
LOG_DIR=logs

# JWT Configuration (Advanced)
JWT_ISSUER=secure-task-management
JWT_AUDIENCE=secure-task-users
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_REFRESH_TTL=7d
```

### Environment Variable Details

| Variable        | Default                 | Description                                             |
| --------------- | ----------------------- | ------------------------------------------------------- |
| `NODE_ENV`      | `development`           | Application environment (development, test, production) |
| `PORT`          | `5000`                  | Server port number                                      |
| `JWT_SECRET`    | `supersecret`           | Secret key for JWT token signing                        |
| `ACCESS_TTL`    | `1h`                    | JWT access token expiration time                        |
| `BCRYPT_ROUNDS` | `10`                    | Number of bcrypt hashing rounds                         |
| `LOG_LEVEL`     | `info`                  | Logging level (error, warn, info, debug)                |
| `CORS_ORIGIN`   | `http://localhost:3000` | Allowed CORS origin                                     |
| `LOG_MAX_SIZE`  | `5242880`               | Maximum log file size in bytes (5MB)                    |
| `LOG_MAX_FILES` | `5`                     | Maximum number of log files to keep                     |

### Security Considerations

- **JWT_SECRET**: Use a strong, unique secret in production
- **BCRYPT_ROUNDS**: Higher values are more secure but slower
- **CORS_ORIGIN**: Restrict to specific domains in production
- **Database Credentials**: Use strong passwords and restrict database access

### Production Environment

For production deployment:

```env
NODE_ENV=production
JWT_SECRET=your-production-secret-key
ACCESS_TTL=15m
BCRYPT_ROUNDS=12
LOG_LEVEL=error
CORS_ORIGIN=https://yourdomain.com
DATABASE_URL=postgresql://user:pass@host:port/db
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Users (Admin only)

- `GET /api/users` - List all users
- `POST /api/users` - Create new user
- `PUT /api/users/:userId/role` - Update user role
- `GET /api/users/:userId` - Get user profile

### Tasks

- `GET /api/tasks` - List tasks (filtered by role)
- `GET /api/tasks/:id` - Get specific task
- `POST /api/tasks` - Create task (Manager/Admin only)
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task (Manager/Admin only)

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd secure-task-management
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Configuration**

   ```bash
   # Copy the example environment file
   cp env.example .env

   # Edit .env with your configuration
   nano .env
   ```

4. **Database Setup**

   ```bash
   # Run migrations
   npm run migrate

   # Seed initial data
   npm run seed
   ```

5. **Start the application**

   ```bash
   # Development mode
   npm run dev

   # Production build
   npm run build
   npm start
   ```

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Security Features

### JWT Authentication

- Secure token generation with configurable expiration
- Automatic token validation on protected routes
- Role information embedded in tokens

### Password Security

- Bcrypt hashing with configurable rounds
- Secure password comparison
- No plain-text password storage

### Access Control

- **RBAC**: Role-based permissions for different user types
- **ABAC**: Context-aware access control based on task attributes
- **Middleware-based**: Centralized permission checking

### Input Validation

- Request body validation
- Role and permission verification
- SQL injection prevention through Sequelize ORM

## Logging

The system uses Winston for comprehensive logging:

- **Request Logs**: All incoming requests with metadata
- **Response Logs**: Response completion with duration tracking
- **Error Logs**: Detailed error logging with stack traces
- **File Rotation**: Automatic log management and rotation
- **Structured Format**: JSON logging for easy parsing

Logs are stored in the `logs/` directory:

- `combined.log` - All application logs
- `error.log` - Error-level logs only

## Database Schema

### Users

- `id`: Primary key
- `name`: User's full name
- `email`: Unique email address
- `password`: Hashed password
- `roleId`: Foreign key to roles table
- `createdBy`: User who created this account

### Roles

- `id`: Primary key
- `name`: Role name (Admin, Manager, Employee)

### Tasks

- `id`: Primary key
- `title`: Task title
- `description`: Task description
- `priority`: Priority level (low, medium, high)
- `assignedTo`: User ID assigned to the task
- `createdBy`: User who created the task

## Development

### Code Structure

- **TypeScript**: Full TypeScript implementation
- **ES6+**: Modern JavaScript features
- **Modular Design**: Clean separation of concerns
- **Middleware Pattern**: Reusable authentication and authorization

### Error Handling

- Centralized error handling
- Consistent error response format
- Comprehensive error logging
- Graceful degradation

### Performance

- Efficient database queries with Sequelize
- Middleware optimization
- Response caching considerations
- Database indexing recommendations

## Deployment

### Production Considerations

- Environment variable configuration
- Database connection pooling
- Log rotation and management
- Security headers and CORS configuration
- Rate limiting implementation

### Docker Support

- Containerized application
- Environment-specific configurations
- Easy deployment and scaling

## Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your changes
4. Add comprehensive tests
5. Submit a pull request

## License

This project is licensed under the ISC License.

## Support

For support and questions, please open an issue in the repository or contact the development team.

---

**Built with ❤️ using modern web technologies**
