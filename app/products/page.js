const products = [
  ['Jelly sweets', '10-piece packet'],
  ['Fizzy sweets', '10-piece packet'],
  ['Blue pencils', '10-piece packet'],
  ['Strawberry pencils', '10-piece packet'],
  ['Pepsi', '330ml can'],
];

export default function ProductsPage() {
  return (
    <>
      <h1>Products</h1>
      <p>Every item below is 75p. Availability may vary.</p>
      <table>
        <caption>AKOS sweets and drinks</caption>
        <thead>
          <tr><th scope="col">Product</th><th scope="col">Size</th><th scope="col">Price</th></tr>
        </thead>
        <tbody>
          {products.map(([name, size]) => (
            <tr key={name}><th scope="row">{name}</th><td>{size}</td><td>£0.75</td></tr>
          ))}
        </tbody>
      </table>
      <h2>Ingredients & allergens</h2>
      <p>Ask us for the packaging information for your chosen product before buying. We do not currently list verified ingredients or dietary information online.</p>
    </>
  );
}
