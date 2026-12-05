import { useState } from 'react';

const fmt = (n: number) => (Number.isFinite(n) ? String(+n.toPrecision(12)) : 'Cannot divide by zero');

export function Calculator() {
  const [disp, setDisp] = useState('0');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const [expr, setExpr] = useState('');

  const apply = (a: number, b: number, o: string) => (o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b);
  const digit = (d: string) => {
    if (fresh) {
      setDisp(d === '.' ? '0.' : d);
      setFresh(false);
    } else if (!(d === '.' && disp.includes('.'))) setDisp(disp === '0' && d !== '.' ? d : disp + d);
  };
  const operator = (o: string) => {
    const v = parseFloat(disp);
    const r = acc !== null && op && !fresh ? apply(acc, v, op) : v;
    setAcc(r);
    setDisp(fmt(r));
    setOp(o);
    setExpr(`${fmt(r)} ${o}`);
    setFresh(true);
  };
  const equals = () => {
    if (acc === null || !op) return;
    const v = parseFloat(disp);
    const r = apply(acc, v, op);
    setExpr(`${fmt(acc)} ${op} ${fmt(v)} =`);
    setDisp(fmt(r));
    setAcc(null);
    setOp(null);
    setFresh(true);
  };
  const clear = () => {
    setDisp('0');
    setAcc(null);
    setOp(null);
    setExpr('');
    setFresh(true);
  };
  const keys = ['%', 'CE', 'C', '⌫', '¹/x', 'x²', '√x', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '='];
  const press = (k: string) => {
    const v = parseFloat(disp);
    if (/^[0-9.]$/.test(k)) return digit(k);
    if (k === '÷') return operator('÷');
    if (['×', '−', '+'].includes(k)) return operator(k);
    if (k === '=') return equals();
    if (k === 'C') return clear();
    if (k === 'CE') return setDisp('0'), setFresh(true);
    if (k === '⌫') return setDisp(disp.length > 1 && !fresh ? disp.slice(0, -1) : '0');
    if (k === '±') return setDisp(fmt(-v));
    if (k === '%') return setDisp(fmt(acc !== null ? (acc * v) / 100 : v / 100)), setFresh(true);
    if (k === '¹/x') return setDisp(fmt(1 / v)), setFresh(true);
    if (k === 'x²') return setDisp(fmt(v * v)), setFresh(true);
    if (k === '√x') return setDisp(fmt(Math.sqrt(v))), setFresh(true);
  };

  return (
    <div
      className="calc"
      tabIndex={0}
      data-autofocus=""
      onKeyDown={(e) => {
        const map: Record<string, string> = { '*': '×', '/': '÷', '-': '−', '+': '+', Enter: '=', '=': '=', Backspace: '⌫', Delete: 'CE', '%': '%' };
        const k = /^[0-9.]$/.test(e.key) ? e.key : map[e.key];
        if (k) {
          e.preventDefault();
          press(k);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          clear();
        }
      }}
    >
      <div className="calc-disp">
        <small>{expr}</small>
        <output>{disp}</output>
      </div>
      <div className="calc-keys">
        {keys.map((k) => (
          <button key={k} className={k === '=' ? 'eq' : /^[0-9.±]$/.test(k) ? 'num' : ''} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
