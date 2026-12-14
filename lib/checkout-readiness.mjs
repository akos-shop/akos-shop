export function createReadinessCheck(connect, onFailure, now = Date.now) {
  let result;
  let expires = 0;
  return function check() {
    if (!result || now() >= expires) {
      expires = now() + 30000;
      result = Promise.resolve().then(connect).then(() => true).catch((error) => {
        onFailure(error);
        return false;
      });
    }
    return result;
  };
}
