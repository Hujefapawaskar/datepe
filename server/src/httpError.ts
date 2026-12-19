/** An error with an HTTP status code and a message that is safe to show to the user. */
export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
