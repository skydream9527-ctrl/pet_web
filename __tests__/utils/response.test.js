const response = require('../../src/utils/response');

describe('Response Utils', () => {
  let mockRes;

  beforeEach(() => {
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  describe('success', () => {
    it('returns success response with defaults', () => {
      response.success(mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        code: 0,
        message: 'success',
        data: null,
      });
    });

    it('returns success response with custom data and message', () => {
      response.success(mockRes, { id: 1 }, 'Created', 201);

      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith({
        code: 0,
        message: 'Created',
        data: { id: 1 },
      });
    });
  });

  describe('error', () => {
    it('returns error response with default status', () => {
      response.error(mockRes, 1001, 'Not found');

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        code: 1001,
        message: 'Not found',
        data: null,
      });
    });

    it('returns error response with custom status', () => {
      response.error(mockRes, 404, 'Resource not found', 404);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith({
        code: 404,
        message: 'Resource not found',
        data: null,
      });
    });
  });

  describe('paginated', () => {
    it('returns paginated response with defaults', () => {
      const list = [{ id: 1 }, { id: 2 }];
      const pagination = { page: 1, total: 2 };

      response.paginated(mockRes, list, pagination);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        code: 0,
        message: 'success',
        data: {
          list,
          pagination,
        },
      });
    });

    it('returns paginated response with custom message', () => {
      response.paginated(mockRes, [], { page: 1, total: 0 }, 'No results');

      expect(mockRes.json).toHaveBeenCalledWith({
        code: 0,
        message: 'No results',
        data: {
          list: [],
          pagination: { page: 1, total: 0 },
        },
      });
    });
  });
});
