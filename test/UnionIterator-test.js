import {
  AsyncIterator,
  UnionIterator,
  ArrayIterator,
  BufferedIterator,
  EmptyIterator,
  union,
  range,
  scheduleTask,
} from '../dist/asynciterator.js';

import { EventEmitter } from 'events';

describe('UnionIterator', () => {
  describe('The UnionIterator function', () => {
    describe('the result when called with `new`', () => {
      let instance;
      before(() => { instance = new UnionIterator(); });

      it('should be a UnionIterator object', () => {
        instance.should.be.an.instanceof(UnionIterator);
      });

      it('should be a AsyncIterator object', () => {
        instance.should.be.an.instanceof(AsyncIterator);
      });

      it('should be an EventEmitter object', () => {
        instance.should.be.an.instanceof(EventEmitter);
      });
    });

    describe('the result when called through `union`', () => {
      let instance;
      before(() => { instance = union(); });

      it('should be an UnionIterator object', () => {
        instance.should.be.an.instanceof(UnionIterator);
      });

      it('should be an AsyncIterator object', () => {
        instance.should.be.an.instanceof(AsyncIterator);
      });

      it('should be an EventEmitter object', () => {
        instance.should.be.an.instanceof(EventEmitter);
      });
    });
  });

  it('should include all data from 3 sources', async () => {
    const iterator = new UnionIterator([
      range(0, 2),
      range(3, 4),
      range(5, 6),
    ]);
    (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5, 6]);
  });

  it('should include all data from 1 non-empty and 4 empty sources', async () => {
    const iterator = new UnionIterator([
      new EmptyIterator(),
      new EmptyIterator(),
      range(0, 2),
      new EmptyIterator(),
      new EmptyIterator(),
    ]);
    (await toArray(iterator)).sort().should.eql([0, 1, 2]);
  });

  describe('when constructed with an array of 0 sources', () => {
    let iterator;
    before(() => {
      const sources = [];
      iterator = new UnionIterator(sources);
    });

    it('should have ended', () => {
      iterator.ended.should.be.true;
    });
  });

  describe('when constructed with an array of 0 sources without autoStart', () => {
    let iterator;
    before(() => {
      const sources = [];
      iterator = new UnionIterator(sources, { autoStart: false });
    });

    describe('before reading', () => {
      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });

    describe('after reading', () => {
      before(done => {
        iterator.read();
        scheduleTask(done);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('when constructed with an array of 1 source', () => {
    let iterator;
    before(() => {
      const sources = [range(0, 2)];
      iterator = new UnionIterator(sources);
    });

    it('should not have ended', () => {
      iterator.ended.should.be.false;
    });
  });

  describe('when constructed with an array of 2 sources', () => {
    let iterator;
    before(() => {
      const sources = [range(0, 2), range(3, 6)];
      iterator = new UnionIterator(sources);
    });

    it('should not have ended', () => {
      iterator.ended.should.be.false;
    });
  });

  describe('when constructed with an empty iterator', () => {
    let iterator;
    before(() => {
      iterator = new UnionIterator(new EmptyIterator());
    });

    it('should have ended', () => {
      iterator.ended.should.be.true;
    });
  });

  describe('when constructed with an iterator of 0 sources', () => {
    let iterator;
    before(() => {
      const sources = [];
      iterator = new UnionIterator(new ArrayIterator(sources));
    });

    it('should have ended', () => {
      iterator.ended.should.be.true;
    });
  });

  describe('when constructed with an iterator of 0 sources without autoStart', () => {
    let iterator;
    before(() => {
      const sources = [];
      iterator = new UnionIterator(new ArrayIterator(sources), { autoStart: false });
    });

    describe('before reading', () => {
      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });

    describe('after reading', () => {
      before(done => {
        iterator.read();
        scheduleTask(done);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('when constructed with an iterator of 1 source', () => {
    let iterator;
    before(() => {
      const sources = [range(0, 2)];
      iterator = new UnionIterator(new ArrayIterator(sources));
    });

    it('should not have ended', () => {
      iterator.ended.should.be.false;
    });
  });

  describe('when constructed with an iterator of 2 sources', () => {
    let iterator;
    before(() => {
      const sources = [range(0, 2), range(3, 6)];
      iterator = new UnionIterator(new ArrayIterator(sources));
    });

    it('should not have ended', () => {
      iterator.ended.should.be.false;
    });
  });

  describe('when the source iterator emits an error', () => {
    let callback, error;
    before(() => {
      const sources = new BufferedIterator();
      const iterator = new UnionIterator(sources);
      iterator.on('error', callback = sinon.spy());
      sources.emit('error', error = new Error('error'));
    });

    it('should emit the error', () => {
      callback.should.have.been.calledOnce;
      callback.should.have.been.calledWith(error);
    });
  });

  describe('when constructed with an iterator and with autoStart', () => {
    let iterator, sourceIterator;
    before(() => {
      const sources = [range(0, 2), range(3, 6)];
      sourceIterator = new ArrayIterator(sources);
      sinon.spy(sourceIterator, 'read');
      iterator = new UnionIterator(sourceIterator, { autoStart: true });
    });

    describe('before reading', () => {
      it('should have read the sources', () => {
        sourceIterator.read.should.have.been.called;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should pass errors', () => {
        const callback = sinon.spy();
        const error = new Error('error');
        iterator.once('error', callback);
        sourceIterator.emit('error', error);
        callback.should.have.been.calledOnce;
        callback.should.have.been.calledWith(error);
      });
    });

    describe('after reading', () => {
      let items;
      before(async () => {
        items = (await toArray(iterator)).sort();
      });

      it('should have emitted all items', () => {
        items.should.eql([0, 1, 2, 3, 4, 5, 6]);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('when constructed with an iterator and with autoStart and one source a promise', () => {
    let iterator, sourceIterator;
    before(() => {
      const sources = [Promise.resolve(range(0, 2)), range(3, 6)];
      sourceIterator = new ArrayIterator(sources);
      sinon.spy(sourceIterator, 'read');
      iterator = new UnionIterator(sourceIterator, { autoStart: true });
    });

    describe('before reading', () => {
      it('should have read the sources', () => {
        sourceIterator.read.should.have.been.called;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should pass errors', () => {
        const callback = sinon.spy();
        const error = new Error('error');
        iterator.once('error', callback);
        sourceIterator.emit('error', error);
        callback.should.have.been.calledOnce;
        callback.should.have.been.calledWith(error);
      });
    });

    describe('after reading', () => {
      let items;
      before(async () => {
        items = (await toArray(iterator)).sort();
      });

      it('should have emitted all items', () => {
        items.should.eql([0, 1, 2, 3, 4, 5, 6]);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('when constructed with an iterator and without autoStart', () => {
    let iterator, sourceIterator;
    before(() => {
      const sources = [range(0, 2), range(3, 6)];
      sourceIterator = new ArrayIterator(sources);
      sinon.spy(sourceIterator, 'read');
      iterator = new UnionIterator(sourceIterator, { autoStart: false });
    });

    describe('before reading', () => {
      it('should not have read the sources', () => {
        sourceIterator.read.should.not.have.been.called;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should pass errors', () => {
        const callback = sinon.spy();
        const error = new Error('error');
        iterator.once('error', callback);
        sourceIterator.emit('error', error);
        callback.should.have.been.calledOnce;
        callback.should.have.been.calledWith(error);
      });
    });

    describe('after reading', () => {
      let items;
      before(async () => {
        items = (await toArray(iterator)).sort();
      });

      it('should have read the sources', () => {
        sourceIterator.read.should.have.been.called;
      });

      it('should have emitted all items', () => {
        items.should.eql([0, 1, 2, 3, 4, 5, 6]);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('when constructed with an iterator and without autoStart and one source as a promise', () => {
    let iterator, sourceIterator;
    before(() => {
      const sources = [Promise.resolve(range(0, 2)), range(3, 6)];
      sourceIterator = new ArrayIterator(sources);
      sinon.spy(sourceIterator, 'read');
      iterator = new UnionIterator(sourceIterator, { autoStart: false });
    });

    describe('before reading', () => {
      it('should not have read the sources', () => {
        sourceIterator.read.should.not.have.been.called;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should pass errors', () => {
        const callback = sinon.spy();
        const error = new Error('error');
        iterator.once('error', callback);
        sourceIterator.emit('error', error);
        callback.should.have.been.calledOnce;
        callback.should.have.been.calledWith(error);
      });
    });

    describe('after reading', () => {
      let items;
      before(async () => {
        items = (await toArray(iterator)).sort();
      });

      it('should have read the sources', () => {
        sourceIterator.read.should.have.been.called;
      });

      it('should have emitted all items', () => {
        items.should.eql([0, 1, 2, 3, 4, 5, 6]);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('a UnionIterator with two sources', () => {
    let iterator, sources;

    beforeEach(() => {
      sources = [
        range(0, 2),
        range(3, 6),
      ];
      iterator = new UnionIterator(sources);
    });

    it('should emit an error when the first iterator emits an error', () => {
      const error = new Error('error');
      const callback = sinon.spy();
      iterator.on('error', callback);
      sources[0].emit('error', error);
      callback.should.have.been.calledOnce;
      callback.should.have.been.calledWith(error);
    });

    it('should emit an error when the second iterator emits an error', () => {
      const error = new Error('error');
      const callback = sinon.spy();
      iterator.on('error', callback);
      sources[1].emit('error', error);
      callback.should.have.been.calledOnce;
      callback.should.have.been.calledWith(error);
    });

    it('should not emit an error when no iterators emit an error', async () => {
      (await toArray(iterator)).should.be.instanceof(Array);
    });

    it('should allow the _read method to be called multiple times', () => {
      iterator._read(1, noop);
      iterator._read(1, noop);
    });

    it('should make a round-robin union of the data elements', async () => {
      (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5, 6]);
    });

    it('should destroy the sources when closing', async () => {
      iterator.close();

      await new Promise(resolve => iterator.on('end', resolve));

      sources[0].closed.should.be.true;
      sources[1].closed.should.be.true;
    });
  });

  describe('a UnionIterator with two sources without destroySources', () => {
    let iterator, sources;

    beforeEach(() => {
      sources = [
        range(0, 2),
        range(3, 6),
      ];
      iterator = new UnionIterator(sources, { destroySources: false });
    });

    it('should make a round-robin union of the data elements', async () => {
      (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5, 6]);
    });

    it('should not destroy the sources when closing', async () => {
      iterator.close();

      await new Promise(resolve => iterator.on('end', resolve));

      sources[0].closed.should.be.false;
      sources[1].closed.should.be.false;
    });
  });

  describe('a UnionIterator with sources that are added dynamically', () => {
    let iterator, sources, sourceIterator;
    before(() => {
      sourceIterator = new BufferedIterator();
      iterator = new UnionIterator(sourceIterator);
      sources = [
        range(0, 2),
        range(3, 5),
        range(6, 7),
      ];
    });

    describe('before sources are added', () => {
      it('returns null on read', () => {
        expect(iterator.read()).to.be.null;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });
    });

    describe('after one source is added', () => {
      before(() => {
        sourceIterator._push(sources[0]);
      });

      it('should read the whole stream', () => {
        expect(iterator.read()).to.equal(0);
        expect(iterator.read()).to.equal(1);
        expect(iterator.read()).to.equal(2);
        expect(iterator.read()).to.be.null;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });
    });


    describe('after two streams have been added', () => {
      before(() => {
        sourceIterator._push(sources[1]);
        sourceIterator._push(sources[2]);
      });

      it('should read 2 streams in round-robin order', async () => {
        // Read 4 buffered items
        expect(iterator.read()).to.equal(3);
        expect(iterator.read()).to.equal(6);
        expect(iterator.read()).to.equal(4);
        expect(iterator.read()).to.equal(7);

        // Buffer
        await new Promise(resolve => scheduleTask(resolve));

        // Read remaining items
        expect(iterator.read()).to.equal(5);
        expect(iterator.read()).to.be.null;
      });

      it('should not have ended', () => {
        expect(iterator.ended).to.be.false;
      });
    });

    describe('after the source stream ends', () => {
      before(() => {
        sourceIterator._end();
      });

      it('returns null on read', () => {
        expect(iterator.read()).to.be.null;
      });

      it('should have ended', () => {
        expect(iterator.ended).to.be.true;
      });
    });
  });

  describe('a UnionIterator with two sources added dynamically with destroySources and without autoStart', () => {
    let iterator, sources, sourcesIterator;

    beforeEach(() => {
      sources = [
        range(0, 2),
        range(3, 6),
      ];
      sourcesIterator = new ArrayIterator(sources, { autoStart: false });
      iterator = new UnionIterator(sourcesIterator);
    });

    it('should make a round-robin union of the data elements', async () => {
      (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5, 6]);
    });

    it('should not destroy the sources when closing', async () => {
      iterator.close();

      await new Promise(resolve => iterator.on('end', resolve));

      sourcesIterator.closed.should.be.true;

      sources[0].closed.should.be.true;
      sources[1].closed.should.be.true;
    });
  });

  describe('a UnionIterator with two sources added dynamically with destroySources and with autoStart', () => {
    let iterator, sources, sourcesIterator;

    beforeEach(() => {
      sources = [
        range(0, 2),
        range(3, 6),
      ];
      sourcesIterator = new BufferedIterator(sources);
      sourcesIterator._push(sources[0]);
      sourcesIterator._push(sources[1]);
      iterator = new UnionIterator(sourcesIterator);
    });

    it('should make a round-robin union of the data elements', async () => {
      sourcesIterator.close();
      (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5, 6]);
    });

    it('should not destroy the sources when closing', async () => {
      iterator.close();

      await new Promise(resolve => iterator.on('end', resolve));

      sourcesIterator.closed.should.be.true;

      sources[0].closed.should.be.true;
      sources[1].closed.should.be.true;
    });
  });

  describe('a UnionIterator with two sources added dynamically without destroySources', () => {
    let iterator, sources, sourcesIterator;

    beforeEach(() => {
      sources = [
        range(0, 2),
        range(3, 6),
      ];
      sourcesIterator = new ArrayIterator(sources, { autoStart: false });
      iterator = new UnionIterator(sourcesIterator, { destroySources: false });
    });

    it('should make a round-robin union of the data elements', async () => {
      (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5, 6]);
    });

    it('should not destroy the sources when closing', async () => {
      iterator.close();

      await new Promise(resolve => iterator.on('end', resolve));

      sourcesIterator.closed.should.be.true;

      sources[0].closed.should.be.false;
      sources[1].closed.should.be.false;
    });
  });

  describe('a UnionIterator with sources that end at different times', () => {
    it('should continue in round-robin order after the first source ends', async () => {
      const iterator = new UnionIterator([range(0, 1), range(10, 13), range(20, 23)]);
      (await toArray(iterator)).should.eql([0, 10, 20, 1, 11, 21, 12, 22, 13, 23]);
    });

    it('should continue in round-robin order after a middle source ends', async () => {
      const iterator = new UnionIterator([range(0, 4), range(10, 10), range(20, 24), range(30, 31)]);
      (await toArray(iterator)).should.eql([0, 10, 20, 30, 1, 21, 31, 2, 22, 3, 23, 4, 24]);
    });

    it('should continue in round-robin order after the last source ends', async () => {
      const iterator = new UnionIterator([range(0, 4), range(10, 14), range(20, 20)]);
      (await toArray(iterator)).should.eql([0, 10, 20, 1, 11, 2, 12, 3, 13, 4, 14]);
    });

    it('should continue in round-robin order with sources that are added dynamically', async () => {
      const iterator = new UnionIterator(range(0, 5).map(i => range(i * 10, i * 10 + i)));
      (await toArray(iterator)).should.eql([0, 10, 20, 30, 40, 50, 11, 21, 31, 41, 51,
        22, 32, 42, 52, 33, 43, 53, 44, 54, 55]);
    });
  });

  describe('a UnionIterator with a source that is not readable', () => {
    let iterator, source;
    before(async () => {
      source = new BufferedIterator();
      sinon.spy(source, 'read');
      iterator = new UnionIterator([source, range(0, 2)]);
      await new Promise(resolve => setImmediate(resolve));
    });

    it('should have read the readable source', () => {
      iterator.read().should.equal(0);
      iterator.read().should.equal(1);
      iterator.read().should.equal(2);
    });

    it('should not have read the source that is not readable', () => {
      source.read.should.not.have.been.called;
    });

    it('should read the source once it becomes readable', async () => {
      source._push(3);
      source.close();
      (await toArray(iterator)).should.eql([3]);
    });
  });

  describe('a UnionIterator with an iterator of sources and maxActiveSources', () => {
    let iterator, sources, pulled;
    before(() => {
      sources = [0, 1, 2, 3].map(() => new BufferedIterator());
      pulled = [];
      iterator = new UnionIterator(range(0, 3).map(i => {
        pulled.push(i);
        return sources[i];
      }), { autoStart: false, maxActiveSources: 2 });
    });

    describe('before reading', () => {
      it('should not have pulled any sources', () => {
        pulled.should.eql([]);
      });
    });

    describe('after reading', () => {
      before(async () => {
        expect(iterator.read()).to.be.null;
        await new Promise(resolve => scheduleTask(resolve));
      });

      it('should have pulled the maximum number of sources', () => {
        pulled.should.eql([0, 1]);
      });
    });

    describe('after an active source has an item', () => {
      before(async () => {
        sources[1]._push('a');
        await new Promise(resolve => scheduleTask(resolve));
      });

      it('should read that item', () => {
        expect(iterator.read()).to.equal('a');
      });

      it('should not have pulled more sources', () => {
        pulled.should.eql([0, 1]);
      });
    });

    describe('after an active source ends', () => {
      before(async () => {
        sources[0].close();
        await new Promise(resolve => setImmediate(resolve));
      });

      it('should have pulled the next source', () => {
        pulled.should.eql([0, 1, 2]);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });

    describe('after all sources have items and end', () => {
      let items;
      before(async () => {
        for (const source of sources) {
          source._push('b');
          source.close();
        }
        items = await toArray(iterator);
      });

      it('should have pulled all sources', () => {
        pulled.should.eql([0, 1, 2, 3]);
      });

      it('should have emitted all items', () => {
        items.should.eql(['b', 'b', 'b']);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('a UnionIterator with maxActiveSources and synchronous sources', () => {
    let items, maxActive;
    before(async () => {
      const created = [];
      maxActive = 0;
      const iterator = new UnionIterator(range(0, 9).map(i => {
        maxActive = Math.max(maxActive, created.filter(source => !source.done).length + 1);
        created.push(range(i * 10, i * 10 + 9));
        return created[i];
      }), { maxActiveSources: 3 });
      items = await toArray(iterator);
    });

    it('should have emitted all items', () => {
      items.sort((a, b) => a - b).should.eql([...Array(100).keys()]);
    });

    it('should not have exceeded the maximum number of active sources', () => {
      maxActive.should.equal(3);
    });
  });

  describe('a UnionIterator with maxActiveSources that is destroyed', () => {
    let iterator, sourcesIterator, pulled;
    before(async () => {
      pulled = [];
      sourcesIterator = range(0, 3).map(i => {
        pulled.push(i);
        return new BufferedIterator();
      });
      iterator = new UnionIterator(sourcesIterator, { maxActiveSources: 1 });
      while (pulled.length === 0)
        await new Promise(resolve => setImmediate(resolve));
      iterator.destroy();
    });

    it('should have pulled one source', () => {
      pulled.should.eql([0]);
    });

    it('should have destroyed the sources iterator', () => {
      sourcesIterator.destroyed.should.be.true;
    });
  });

  describe('a UnionIterator with maxActiveSources and a sources iterator that becomes readable', () => {
    let iterator, sourcesIterator;
    before(() => {
      sourcesIterator = new BufferedIterator();
      iterator = new UnionIterator(sourcesIterator, { maxActiveSources: 2 });
    });

    it('should read sources that are added later', async () => {
      await new Promise(resolve => setImmediate(resolve));
      sourcesIterator._push(range(0, 1));
      sourcesIterator._push(range(2, 3));
      sourcesIterator._push(range(4, 5));
      sourcesIterator.close();
      (await toArray(iterator)).sort().should.eql([0, 1, 2, 3, 4, 5]);
    });
  });

  describe('a UnionIterator with maxActiveSources and a source that is destroyed', () => {
    it('should pull the next source when another active source has items', async () => {
      const sources = [new BufferedIterator(), new BufferedIterator(), range(2, 3)];
      const iterator = new UnionIterator(new ArrayIterator(sources), { maxActiveSources: 2 });
      const items = toArray(iterator);
      await new Promise(resolve => setImmediate(resolve));
      sources[0].destroy();
      sources[1]._push(1);
      sources[1].close();
      (await items).sort().should.eql([1, 2, 3]);
    });

    it('should pull the next source when it is read', async () => {
      const sources = [new BufferedIterator(), range(1, 2)], pulled = [];
      const iterator = new UnionIterator(range(0, 1).map(i => {
        pulled.push(i);
        return sources[i];
      }), { autoStart: false, maxActiveSources: 1 });
      await new Promise(resolve => setImmediate(resolve));
      expect(iterator.read()).to.be.null;
      await new Promise(resolve => setImmediate(resolve));
      pulled.should.eql([0]);

      sources[0].destroy();
      expect(iterator.read()).to.be.null;
      await new Promise(resolve => setImmediate(resolve));
      pulled.should.eql([0, 1]);
      (await toArray(iterator)).should.eql([1, 2]);
    });
  });

  it('should end with an empty iterator of sources and maxActiveSources without autoStart', async () => {
    const iterator = new UnionIterator(new EmptyIterator(), { autoStart: false, maxActiveSources: 1 });
    (await toArray(iterator)).should.eql([]);
  });

  it('should read ended and promised sources with maxActiveSources', async () => {
    const sources = new ArrayIterator([new EmptyIterator(), Promise.resolve(range(0, 2)), new EmptyIterator(), range(3, 4)]);
    const iterator = new UnionIterator(sources, { maxActiveSources: 1 });
    (await toArray(iterator)).should.eql([0, 1, 2, 3, 4]);
  });

  it('should read sources one at a time with a maxActiveSources below 1', async () => {
    const iterator = new UnionIterator(range(0, 2).map(i => range(i * 10, i * 10 + 1)), { maxActiveSources: 0 });
    (await toArray(iterator)).should.eql([0, 1, 10, 11, 20, 21]);
  });

  it('should read many sources with maxActiveSources', async () => {
    const iterator = new UnionIterator(range(0, 9999).map(i => range(i, i)), { maxActiveSources: 8 });
    (await toArray(iterator)).sort((a, b) => a - b).should.eql([...Array(10000).keys()]);
  });

  it('should end when a source is destroyed', async () => {
    const destroyed = new BufferedIterator();
    const iterator = new UnionIterator([destroyed, range(0, 2)]);
    destroyed.destroy();
    (await toArray(iterator)).should.eql([0, 1, 2]);
  });

  for (const method of ['_end', 'destroy']) {
    describe(`a UnionIterator with a source that calls ${method} while it is read`, () => {
      let source;
      beforeEach(() => {
        source = new AsyncIterator();
        source.readable = true;
        source.read = () => {
          source[method]();
          return null;
        };
      });

      it('should end', async () => {
        (await toArray(new UnionIterator([source]))).should.eql([]);
      });

      it('should pull the next source with maxActiveSources', async () => {
        const sources = new ArrayIterator([source, range(0, 1)]);
        (await toArray(new UnionIterator(sources, { maxActiveSources: 1 }))).should.eql([0, 1]);
      });
    });
  }

  it('should read many sources', async () => {
    const iterator = new UnionIterator(range(0, 9999).map(i => range(i, i)));
    (await toArray(iterator)).should.eql([...Array(10000).keys()]);
  });

  it('should end when closed while sources are still being added', async () => {
    const sources = new BufferedIterator();
    const iterator = new UnionIterator(sources);
    sources._push(range(0, 0));
    await new Promise(resolve => iterator.once('readable', resolve));

    iterator.close();
    sources._push(range(1, 1));
    await new Promise(resolve => {
      iterator.on('end', resolve);
      // Read the last item right after the union received another source
      sources.once('data', () => iterator.read().should.equal(0));
    });
  });

  it('should end when the end event of the source stream is delayed', async () => {
    const delayed = new AsyncIterator();
    const iterator = new UnionIterator(delayed);
    delayed.readable = true;
    scheduleTask(() => delayed.close());
    (await toArray(iterator)).should.eql([]);
  });
});

function toArray(stream) {
  return new Promise((resolve, reject) => {
    const array = [];
    stream.on('data', data => array.push(data));
    stream.on('error', reject);
    stream.on('end', () => resolve(array));
  });
}

function noop() { /* */ }
