/**
 * What the terminal remembers for the whole visit (terminal.js `hist`,
 * `saved`): the command history and the log, which survive closing the
 * window and `exit`. Plus the hand-off for commands sent from elsewhere
 * (`KOS.runInTerminal` / `KOS.termGo`).
 */

/** Commands typed this visit, oldest first, consecutive duplicates dropped. */
export const history: string[] = [];

export function remember(cmd: string): void {
  if (history[history.length - 1] !== cmd) history.push(cmd);
}

/** The log's nodes while the terminal is closed. */
let savedLog: Node[] | null = null;

export function saveLog(nodes: Node[]): void {
  savedLog = nodes;
}

export function takeLog(): Node[] | null {
  return savedLog;
}

/** A command handed to the terminal from outside (a post, the Lab). */
export interface Sent {
  cmd: string;
  /** Where it came from: a locale-less href to go back to. */
  from?: string;
}

type Receiver = (s: Sent) => void;
let receiver: Receiver | null = null;
const queue: Sent[] = [];

/** The mounted terminal takes sent commands (and anything queued). */
export function receive(fn: Receiver): () => void {
  receiver = fn;
  queue.splice(0).forEach(fn);
  return () => {
    if (receiver === fn) receiver = null;
  };
}

/** Deliver now, or once the terminal has mounted. */
export function send(s: Sent): void {
  if (receiver) receiver(s);
  else queue.push(s);
}
