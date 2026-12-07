import { ArrayIterator, TransformIterator } from '../dist/asynciterator.js';

function noop() {
  // empty function to drain an iterator
}

function run(iterator) {
  return new Promise((resolve, reject) => {
    iterator.on('data', noop);
    iterator.on('error', reject);
    iterator.on('end', resolve);
  });
}

async function perf(description, iterator) {
  const now = performance.now();
  await run(iterator);
  console.log(description, performance.now() - now);
}

const items = new Array(1_000_000).fill(true).map((_, i) => i);

function baseIterator() {
  return new ArrayIterator(items);
}

class SynchronousTransformIterator extends TransformIterator {
  _transform(item, done, push) {
    push(item);
    done();
  }
}

(async () => {
  await run(new TransformIterator(baseIterator())); // warm-up run

  await perf('1,000,000 elems TransformIterator\t\t\t\t',
    new TransformIterator(baseIterator()));
  await perf('1,000,000 elems TransformIterator with promised source\t\t',
    new TransformIterator(() => Promise.resolve(baseIterator()), { autoStart: false }));

  let iterator = baseIterator();
  for (let i = 0; i < 5; i++)
    iterator = new TransformIterator(iterator);
  await perf('1,000,000 elems 5 TransformIterators\t\t\t\t', iterator);

  await perf('1,000,000 elems TransformIterator with synchronous _transform\t',
    new SynchronousTransformIterator(baseIterator()));
  await perf('1,000,000 elems transform with map\t\t\t\t',
    baseIterator().transform({ map: item => item }));
  await perf('1,000,000 elems transform with synchronous transform\t\t',
    baseIterator().transform({ transform: (item, done, push) => push(item) || done() }));
  await perf('1,000,000 elems append\t\t\t\t\t\t',
    baseIterator().append([0]));
})();
