import net from "node:net";

/**
 * Checks Redis/Valkey connectivity using direct TCP socket connection checks.
 * Allows quick connection pings before caching client libraries are initialized.
 */
export function checkRedis(
  host: string,
  port: number,
): Promise<{ status: "UP" | "DOWN"; error?: string }> {
  return new Promise((resolve) => {
    const socket = new net.Socket();

    // Set 2 seconds connection timeout limit
    socket.setTimeout(2000);

    socket.on("connect", () => {
      socket.destroy();
      resolve({ status: "UP" });
    });

    const onError = (err: Error) => {
      socket.destroy();
      resolve({ status: "DOWN", error: err.message });
    };

    socket.on("error", onError);
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ status: "DOWN", error: "Connection timed out" });
    });

    socket.connect(port, host);
  });
}
