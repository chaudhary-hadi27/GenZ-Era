export default function ProductsLoading() {
  return (
    <div className="container-pad py-10 space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-border/60 rounded-xl" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="h-72 bg-border/40 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
