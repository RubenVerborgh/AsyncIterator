import {
  AsyncIterator,
  ArrayIterator,
  WrappingIterator,
  TransformIterator,
  EmptyIterator,
  IntegerIterator,
  fromIterable,
  fromIterator,
  wrap,
} from '../dist/asynciterator.js';

import { EventEmitter } from 'events';
import { Readable } from 'stream';

describe('WrappingIterator', () => {
  describe('The WrappingIterator function', () => {
    describe('the result when called with `new`', () => {
      let iterator;
      before(() => { iterator = new WrappingIterator(); });

      it('should be an AsyncWrapper object', () => {
        iterator.should.be.an.instanceof(WrappingIterator);
      });

      it('should be an AsyncIterator object', () => {
        iterator.should.be.an.instanceof(AsyncIterator);
      });

      it('should be an EventEmitter object', () => {
        iterator.should.be.an.instanceof(EventEmitter);
      });
    });
  });

  describe('constructed without a source', () => {
    let iterator, source;
    before(() => {
      source = new AsyncIterator();
      source.read = () => 'item';
      iterator = new WrappingIterator();
    });

    describe('before a source is set', () => {
      it('should not be readable', () => {
        expect(iterator.readable).to.be.false;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });

      it('should return null upon read', () => {
        expect(iterator.read()).to.be.null;
      });
    });

    describe('after a source is set', () => {
      before(() => {
        iterator.source = new ArrayIterator([1, 2, 3]);
      });

      it('should be readable', () => {
        expect(iterator.readable).to.be.true;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });

      it('should return the first item upon read', () => {
        expect(iterator.read()).to.equal(1);
      });

      it('disallows setting another source', () => {
        (() => { iterator.source = new EmptyIterator(); })
          .should.throw('The source cannot be changed after it has been set');
      });
    });
  });

  describe('constructed with a promise to a source', () => {
    let iterator, resolve;
    before(() => {
      iterator = new WrappingIterator(new Promise(r => {
        resolve = r;
      }));
    });

    describe('before the promise resolves', () => {
      it('should not be readable', () => {
        expect(iterator.readable).to.be.false;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });

      it('should return null upon read', () => {
        expect(iterator.read()).to.be.null;
      });

      it('disallows setting another source', () => {
        (() => { iterator.source = new EmptyIterator(); })
          .should.throw('The source cannot be changed after it has been set');
      });
    });

    describe('after the promise resolves', () => {
      before(() => {
        resolve(new ArrayIterator([1, 2, 3]));
      });

      it('should be readable', () => {
        expect(iterator.readable).to.be.true;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });

      it('should return the first item upon read', () => {
        expect(iterator.read()).to.equal(1);
      });

      it('disallows setting another source', () => {
        (() => { iterator.source = new EmptyIterator(); })
          .should.throw('The source cannot be changed after it has been set');
      });
    });
  });

  describe('with an AsyncIterator as source', () => {
    let iterator, source;
    before(() => {
      source = new AsyncIterator();
      source.read = () => 'item';
      iterator = new WrappingIterator(source);
    });

    describe('before the source becomes readable', () => {
      it('should not be readable', () => {
        expect(iterator.readable).to.be.false;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });

      it('should return null upon read', () => {
        expect(iterator.read()).to.be.null;
      });
    });

    describe('after the source becomes readable', () => {
      before(() => {
        source.readable = true;
      });

      it('should not be readable', () => {
        expect(iterator.readable).to.be.true;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });

      it('should return the item upon read', () => {
        expect(iterator.read()).to.equal('item');
      });
    });
  });

  describe('with an AsyncIterator source that temporarily runs out of items', () => {
    let iterator, source, nextSourceItem;
    before(() => {
      nextSourceItem = 'first';
      source = new AsyncIterator();
      source.read = () => {
        const item = nextSourceItem;
        nextSourceItem = null;
        source.readable = false;
        return item;
      };
      source.readable = true;
      iterator = new WrappingIterator(source);
    });

    describe('after the source runs out of items', () => {
      before(() => {
        iterator.read();
      });

      it('should return null upon read', () => {
        expect(iterator.read()).to.be.null;
      });

      it('should not be readable', () => {
        expect(iterator.readable).to.be.false;
      });
    });

    describe('after the source becomes readable again', () => {
      before(done => {
        iterator.once('readable', done);
        nextSourceItem = 'second';
        source.readable = true;
      });

      it('should return the next item upon read', () => {
        expect(iterator.read()).to.equal('second');
      });
    });
  });

  describe('with an empty iterable', () => {
    let iterator;
    before(() => { iterator = fromIterable((function * () { /* empty */ })()); });

    it('should be readable', () => {
      expect(iterator.readable).to.be.true;
    });

    it('should end after reading null', done => {
      iterator.on('end', done);
      expect(iterator.read()).to.be.null;
    });

    it('should not be readable anymore', () => {
      expect(iterator.readable).to.be.false;
    });
  });

  describe('with an iterable that emits one item', () => {
    let iterator;
    before(() => { iterator = fromIterable((function * () { yield 'first'; })()); });

    it('should be readable', () => {
      expect(iterator.readable).to.be.true;
    });

    it('should read the first item', () => {
      expect(iterator.read()).to.equal('first');
    });

    it('should end after the second invocation of read, which should return null', done => {
      expect(iterator.on('end', done).read()).to.equal(null);
    });

    it('should not be readable anymore', () => {
      expect(iterator.readable).to.be.false;
    });
  });

  describe('with an iterable that emits 10 items', () => {
    let iterator;
    beforeEach(() => {
      iterator = new WrappingIterator((function * () {
        for (let i = 0; i < 10; i += 1)
          yield i;
      })());
    });

    it('should emit all items', async () => {
      const arr = await iterator.toArray();
      expect(arr).to.deep.equal([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });
  });

  describe('with an iterable that emits null values', () => {
    let iterator;
    beforeEach(() => {
      iterator = new WrappingIterator((function * () {
        yield 0;
        yield null;
        yield null;
        yield 1;
        yield null;
        yield null;
      })());
    });

    it('should skip null values', async () => {
      const arr = await iterator.toArray();
      expect(arr).to.deep.equal([0, 1]);
    });
  });

  describe('with an iterator that emits one item', () => {
    let iterator;
    before(() => {
      let done = false;
      iterator = fromIterator({
        next: () => {
          if (done)
            return { done };
          done = true;
          return { value: 'first' };
        },
      });
    });

    it('should be readable', () => {
      expect(iterator.readable).to.be.true;
    });

    it('should read the first item', () => {
      expect(iterator.read()).to.equal('first');
    });

    it('should end after the second invocation of read, which should return null', done => {
      expect(iterator.on('end', done).read()).to.equal(null);
    });

    it('should not be readable anymore', () => {
      expect(iterator.readable).to.be.false;
    });
  });

  describe('with an array source', () => {
    let iterator, source;
    before(() => {
      source = [0, 1, 2, 3, 4];
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a promise that resolves after closing', () => {
    let iterator;
    before(() => {
      let resolve;
      iterator = new WrappingIterator(new Promise(r => {
        resolve = r;
      }));
      iterator.close();
      resolve([1, 2, 3]);
    });

    it('should not emit any items', async () => {
      expect(await iterator.toArray()).to.deep.equal([]);
    });
  });

  describe('with an array source', () => {
    let iterator, source;
    before(() => {
      source = [0, 1, 2, 3, 4];
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a promisified array source', () => {
    let iterator, source;
    before(() => {
      source = Promise.resolve([0, 1, 2, 3, 4]);
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a stream.Readable source', () => {
    let iterator, source;
    before(() => {
      source = Readable.from([0, 1, 2, 3, 4]);
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a promisified stream.Readable source', () => {
    let iterator, source;
    before(() => {
      source = Promise.resolve(Readable.from([0, 1, 2, 3, 4]));
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with an ArrayIterator source', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([0, 1, 2, 3, 4]);
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a promisified ArrayIterator source', () => {
    let iterator, source;
    before(() => {
      source = Promise.resolve(new ArrayIterator([0, 1, 2, 3, 4]));
      iterator = new WrappingIterator(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with an EmptyIterator source that never emits a readable event', () => {
    let iterator;
    before(() => {
      iterator = new WrappingIterator(new EmptyIterator());
      captureEvents(iterator, 'readable', 'end');
    });

    it('should have emitted the end event', () => {
      expect(iterator._eventCounts.end).to.equal(1);
    });
  });

  describe('with a promisified IntegerIterator', () => {
    let iterator, source;
    before(() => {
      source = Promise.resolve(new IntegerIterator({ start: 0, step: 1, end: 4 }));
      iterator = new WrappingIterator(source);
      captureEvents(iterator, 'readable');
    });

    it('should have emitted the readable event', () => {
      expect(iterator._eventCounts.readable).to.be.gt(0);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a buffering AsyncIterator source with autoStart: false', () => {
    let iterator, source;
    before(() => {
      source = new TransformIterator(new ArrayIterator([0, 1, 2, 3, 4]), { autoStart: false });
      iterator = new WrappingIterator(source);
      captureEvents(iterator, 'readable');
    });

    it('should have emitted the readable event', () => {
      expect(iterator._eventCounts.readable).to.be.gt(0);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a buffering AsyncIterator source with autoStart: true', () => {
    let iterator;
    let source;

    before(done => {
      source = new TransformIterator(new ArrayIterator([0, 1, 2, 3, 4]), { autoStart: true });
      source.once('readable', done);
      iterator = new WrappingIterator(source);
      captureEvents(iterator, 'readable');
    });

    it('should have emitted the readable event', () => {
      expect(iterator._eventCounts.readable).to.be.gt(0);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a rejecting promise as a source', () => {
    it('should emit the error', done => {
      const error = new Error('some error');
      const iterator = new WrappingIterator(Promise.reject(error));
      iterator.once('error', e => {
        expect(e).to.equal(error);
        done();
      });
    });
  });

  describe('with a stream.Readable source that emits an error', () => {
    it('should relay the error downstream', done => {
      const error = new Error('some error');
      const source = new Readable({
        read() {
          return null;
        },
      });
      const iterator = new WrappingIterator(source);
      iterator.once('error', e => {
        expect(e).to.equal(error);
        done();
      });
      source.emit('error', error);
    });
  });
});

describe('wrap', () => {
  describe('with a stream.Readable source', () => {
    let iterator;
    let source;
    before(() => {
      source = Readable.from([0, 1, 2, 3, 4]);
      iterator = wrap(source);
    });

    it('should return an instance of WrappingIterator', async () => {
      expect(iterator).to.be.instanceof(WrappingIterator);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a promisified stream.Readable source', () => {
    let iterator, source;
    before(() => {
      source = Promise.resolve(Readable.from([0, 1, 2, 3, 4]));
      iterator = wrap(source);
    });

    it('should return an instance of WrappingIterator', async () => {
      expect(iterator).to.be.instanceof(WrappingIterator);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with an AsyncIterator source', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([0, 1, 2, 3, 4]);
      iterator = wrap(source);
    });

    it('should return the source itself', () => {
      expect(iterator).to.equal(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with an array source', () => {
    let iterator, source;
    before(() => {
      source = [0, 1, 2, 3, 4];
      iterator = wrap(source);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with an array source and options', () => {
    let iterator, source;
    before(() => {
      source = [0, 1, 2, 3, 4];
      iterator = wrap(source, { autoStart: true });
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a rejecting promise as a source', () => {
    it('should return an instance of WrappingIterator', done => {
      const err = new Error('some error');
      const iterator = wrap(Promise.reject(err));
      expect(iterator).to.be.instanceof(WrappingIterator);
      iterator.once('error', _err => {
        expect(_err).to.equal(err);
        done();
      });
    });
  });

  describe('with an invalid source', () => {
    it('should throw an error', done => {
      try {
        wrap({});
      }
      catch (err) {
        expect(err.message).to.match(/^Invalid source/);
        done();
      }
    });
  });

  describe('with an instance of Iterator as the source', () => {
    let source;
    let iterator;
    before(() => {
      source = (function * () {
        for (let i = 0; i < 5; i += 1)
          yield i;
      }());
      iterator = wrap(source);
    });

    it('should return an instance of WrappingIterator', () => {
      expect(iterator).to.be.instanceof(WrappingIterator);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with an instance of Iterable as the source', () => {
    let source;
    let iterator;
    before(() => {
      source = {
        *[Symbol.iterator]() {
          for (let i = 0; i < 5; i += 1)
            yield i;
        },
      };
      iterator = wrap(source);
    });

    it('should return an instance of WrappingIterator', () => {
      expect(iterator).to.be.instanceof(WrappingIterator);
    });

    it('should emit all items', async () => {
      expect(await iterator.toArray()).to.deep.equal([0, 1, 2, 3, 4]);
    });
  });

  describe('with a source that is explicitly set to be destroyed', () => {
    let source;

    before(async () => {
      source = new IntegerIterator({ start: 1, step: 1, end: 4 });
      sinon.spy(source, 'destroy');
      await wrap(Promise.resolve(source), { destroySource: true }).toArray();
    });

    it('should have destroyed the source', async () => {
      source.destroy.should.have.been.calledOnce;
    });
  });

  describe('with a source that is explicitly set not to be destroyed', () => {
    let source;

    before(async () => {
      source = new IntegerIterator({ start: 1, step: 1, end: 4 });
      sinon.spy(source, 'destroy');
      await wrap(Promise.resolve(source), { destroySource: false }).toArray();
    });

    it('should have destroyed the source', async () => {
      source.destroy.should.not.have.been.called;
    });
  });

  describe('with a source that is implicitly set to be destroyed', () => {
    let source;

    before(async () => {
      source = new IntegerIterator({ start: 1, step: 1, end: 4 });
      sinon.spy(source, 'destroy');
      await wrap(Promise.resolve(source)).toArray();
    });

    it('should have destroyed the source', async () => {
      source.destroy.should.have.been.calledOnce;
    });
  });

  describe('with a source provided by a slow-resolving promise that is explicitly set to be destroyed', () => {
    let source;
    let iterator;
    let resolvePromise;

    before(async () => {
      source = new IntegerIterator({ start: 1, step: 1, end: 4 });
      sinon.spy(source, 'destroy');
      iterator = wrap(new Promise(resolve => { resolvePromise = resolve; }), { destroySource: true });
    });

    describe('Before the promise resolves', () => {
      it('should allow destruction', () => {
        iterator.destroy();
      });
    });

    describe('After the promise resolves', () => {
      before(() => {
        resolvePromise(source);
      });
      it('should have destroyed the source', async () => {
        source.destroy.should.have.been.calledOnce;
      });
    });
  });

  describe('with a source provided by a slow-resolving promise that is explicitly set not to be destroyed', () => {
    let source;
    let iterator;
    let resolvePromise;

    before(async () => {
      source = new IntegerIterator({ start: 1, step: 1, end: 4 });
      sinon.spy(source, 'destroy');
      iterator = wrap(new Promise(resolve => { resolvePromise = resolve; }), { destroySource: false });
    });

    describe('Before the promise resolves', () => {
      it('should allow destruction', () => {
        iterator.destroy();
      });
    });

    describe('After the promise resolves', () => {
      before(() => {
        resolvePromise(source);
      });
      it('should not have destroyed the source', async () => {
        source.destroy.should.not.have.been.called;
      });
    });
  });

  describe('with a generator source', () => {
    let source;
    beforeEach(() => {
      source = (function * () {
        yield 1;
        yield 2;
      }());
      sinon.spy(source, 'return');
    });

    it('should return the generator when destroyed early', () => {
      const iterator = wrap(source);
      iterator.read();
      iterator.destroy();
      source.return.should.have.been.calledOnce;
    });

    it('should return the generator when closed early', done => {
      const iterator = wrap(source);
      iterator.read();
      iterator.on('end', () => {
        source.return.should.have.been.calledOnce;
        done();
      });
      iterator.close();
    });

    it('should return the generator when destroyed before its promise resolves', async () => {
      const sourcePromise = Promise.resolve(source);
      wrap(sourcePromise).destroy();
      await sourcePromise;
      source.return.should.have.been.calledOnce;
    });

    it('should return the generator when wrapped with buffering options and destroyed early', () => {
      wrap(source, { maxBufferSize: 1 }).destroy();
      source.return.should.have.been.calledOnce;
    });

    it('should not return the generator when destroySource is false', () => {
      const iterator = wrap(source, { destroySource: false });
      iterator.read();
      iterator.destroy();
      source.return.should.not.have.been.called;
    });

    it('should not return the generator when it ends by itself', async () => {
      expect(await wrap(source).toArray()).to.deep.equal([1, 2]);
      source.return.should.not.have.been.called;
    });
  });

  describe('with an iterator source whose return throws', () => {
    it('should emit the error and still end when closed early', done => {
      const returnError = new Error('return failed');
      const iterator = wrap({ next: () => ({ value: 1 }), return: () => { throw returnError; } });
      const emittedErrors = [];
      iterator.read();
      iterator.on('error', error => emittedErrors.push(error));
      iterator.on('end', () => {
        emittedErrors.should.deep.equal([returnError]);
        done();
      });
      iterator.close();
    });
  });
});
