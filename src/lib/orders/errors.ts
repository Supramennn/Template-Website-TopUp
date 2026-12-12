export class OrderError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    options: {
      status?: number;
      code: string;
      fieldErrors?: Record<string, string>;
    },
  ) {
    super(message);
    this.name = "OrderError";
    this.status = options.status ?? 400;
    this.code = options.code;
    this.fieldErrors = options.fieldErrors;
  }
}
