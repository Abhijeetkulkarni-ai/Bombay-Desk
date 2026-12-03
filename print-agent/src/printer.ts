import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const execFileAsync = promisify(execFile);

export interface PrinterInfo {
  name: string;
  status?: string;
  isDefault?: boolean;
}

export async function getPrinters(): Promise<PrinterInfo[]> {
  if (process.platform === "darwin") {
    return getMacPrinters();
  }

  if (process.platform === "win32") {
    return getWindowsPrinters();
  }

  return getLinuxPrinters();
}

async function getMacPrinters(): Promise<PrinterInfo[]> {
  const { stdout } = await execFileAsync("lpstat", ["-p"]);

  return stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^printer\s+(\S+)/);

      return {
        name: match?.[1] ?? line,
      };
    });
}

async function getWindowsPrinters(): Promise<PrinterInfo[]> {
  const { stdout } = await execFileAsync(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      "Get-Printer | Select-Object Name,PrinterStatus,Default | ConvertTo-Json",
    ]
  );

  if (!stdout.trim()) {
    return [];
  }

  const parsed = JSON.parse(stdout);

  const printers = Array.isArray(parsed)
    ? parsed
    : [parsed];

  return printers.map((printer) => ({
    name: printer.Name,
    status: String(printer.PrinterStatus ?? ""),
    isDefault: Boolean(printer.Default),
  }));
}

async function getLinuxPrinters(): Promise<PrinterInfo[]> {
  const { stdout } = await execFileAsync("lpstat", ["-p"]);

  return stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^printer\s+(\S+)/);

      return {
        name: match?.[1] ?? line,
      };
    });
}

/**
 * Send plain text to a printer through the operating system.
 */
export async function printText(
  printerName: string,
  content: string
): Promise<string> {
  if (!printerName) {
    throw new Error("Printer name is required");
  }

  if (!content) {
    throw new Error("Print content is empty");
  }

  if (
    process.platform === "darwin" ||
    process.platform === "linux"
  ) {
    return printUnix(printerName, content);
  }

  throw new Error(
    `Printing is not implemented for ${process.platform} yet`
  );
}

async function printUnix(
  printerName: string,
  content: string
): Promise<string> {
  const filePath = join(
    tmpdir(),
    `restopos-print-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.txt`
  );

  try {
    await writeFile(filePath, content, "utf8");

    const { stdout, stderr } = await execFileAsync(
      "lp",
      [
        "-d",
        printerName,
        filePath,
      ]
    );

    if (stderr.trim()) {
      console.warn(
        "[PRINT] lp warning:",
        stderr.trim()
      );
    }

    return stdout.trim();
  } finally {
    await unlink(filePath).catch(() => {});
  }
}