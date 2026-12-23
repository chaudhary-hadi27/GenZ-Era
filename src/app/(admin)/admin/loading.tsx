export default function AdminLoading() {
  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
      <div className="h-8 w-56 bg-border/60 rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-border/40 rounded-2xl" />
        ))}
      </div>
      <div className="h-64 bg-border/40 rounded-2xl" />
    </div>
  );
}
