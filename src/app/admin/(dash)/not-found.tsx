export default function AdminNotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-2 rounded-lg border border-line bg-surface p-4">
      <h1 className="text-base font-semibold">Not found</h1>
      <p className="text-sm text-muted">
        This item does not exist (any more). Pick another from the menu.
      </p>
    </div>
  );
}
