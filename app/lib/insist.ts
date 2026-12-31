// On a bad line one request can get stuck while the next one goes straight through. So when there is no
// answer after 5 seconds, the same goes out once more beside it, and again after 10. The first answer
// counts. Only for what may arrive more than once.
const AGAIN_AFTER = 5 * 1000;
const TRIES = 3;

// `over` ends it from outside. It is used up afterwards.
export async function insist<T>(send: (signal: AbortSignal) => Promise<T>, over = new AbortController()): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  let sent = 0;
  let failed = 0;
  try {
    return await new Promise<T>((resolve, reject) => {
      const next = () => {
        clearTimeout(timer);
        if (sent === TRIES) return over.abort(); // 15 seconds without an answer
        sent++;
        timer = setTimeout(next, AGAIN_AFTER);
        send(over.signal).then(resolve, (trouble) => {
          failed++;
          if (over.signal.aborted || failed === TRIES) reject(trouble);
          else if (failed === sent) next(); // none is on its way any more
        });
      };
      next();
    });
  } finally {
    clearTimeout(timer!);
    over.abort(); // what is still stuck
  }
}
