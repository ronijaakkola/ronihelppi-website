import { useState } from 'react';
import ProductOptions from './ProductOptions';

export default function ProductOptionsDemo() {
  const [level, setLevel] = useState(0);
  const [qty, setQty] = useState(1);

  return <ProductOptions level={level} qty={qty} onLevel={setLevel} onQty={setQty} />;
}
