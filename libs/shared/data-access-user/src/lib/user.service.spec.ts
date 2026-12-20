import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { UserService, User } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  const baseUrl = 'http://localhost:3000/api/users';

  const mockUsers: User[] = [
    { id: 1, name: 'John Doe', email: 'john@example.com' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [UserService]
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should retrieve all users', () => {
    service.getUsers().subscribe((users) => {
      expect(users).toEqual(mockUsers);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockUsers);
  });

  it('should retrieve a single user by id', () => {
    const user = mockUsers[0];

    service.getUser(1).subscribe((result) => {
      expect(result).toEqual(user);
    });

    const req = httpMock.expectOne(`${baseUrl}/1`);
    expect(req.request.method).toBe('GET');
    req.flush(user);
  });

  it('should create a new user', () => {
    const payload = { name: 'Alex Rivera', email: 'alex@example.com' };
    const created: User = { id: 3, ...payload };

    service.createUser(payload).subscribe((user) => {
      expect(user).toEqual(created);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(created, { status: 201, statusText: 'Created' });
  });

  it('should update an existing user', () => {
    const changes = { name: 'John Updated' };
    const updated: User = { ...mockUsers[0], ...changes };

    service.updateUser(1, changes).subscribe((user) => {
      expect(user).toEqual(updated);
    });

    const req = httpMock.expectOne(`${baseUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(changes);
    req.flush(updated);
  });

  it('should delete a user', () => {
    const deleted = mockUsers[0];

    service.deleteUser(1).subscribe((user) => {
      expect(user).toEqual(deleted);
    });

    const req = httpMock.expectOne(`${baseUrl}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(deleted);
  });

  it('should propagate a 404 error when a user is not found', () => {
    service.getUser(99).subscribe({
      next: () => fail('Expected an error, not a user'),
      error: (error) => {
        expect(error.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(`${baseUrl}/99`);
    req.flush(
      { error: 'User not found' },
      { status: 404, statusText: 'Not Found' }
    );
  });
});