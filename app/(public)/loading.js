// Shown as soon as a link is clicked, while the server renders the next page.
// The navbar and footer stay in place; pages with their own loading.js
// (Products) use that instead.
export default function Loading() {
  return (
    <div role="status" className="container-page min-h-[70vh] animate-pulse py-16 motion-reduce:animate-none">
      <span className="sr-only">Loading page</span>
      <div aria-hidden="true">
        <div className="mx-auto h-10 w-2/3 max-w-md rounded-full bg-mist-100" />
        <div className="mx-auto mt-5 h-4 w-5/6 max-w-2xl rounded-full bg-mist-100" />
        <div className="mt-12 grid gap-5 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-56 rounded-3xl bg-mist-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
