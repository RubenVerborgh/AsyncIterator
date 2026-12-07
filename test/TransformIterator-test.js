import {
  AsyncIterator,
  BufferedIterator,
  EmptyIterator,
  ArrayIterator,
  TransformIterator,
  wrap,
  scheduleTask,
  DESTINATION,
} from '../dist/asynciterator.js';

import { EventEmitter } from 'events';

describe('TransformIterator', () => {
  describe('The TransformIterator function', () => {
    describe('the result when called with `new`', () => {
      let instance;
      before(() => { instance = new TransformIterator(); });

      it('should be a TransformIterator object', () => {
        instance.should.be.an.instanceof(TransformIterator);
      });

      it('should be a BufferedIterator object', () => {
        instance.should.be.an.instanceof(BufferedIterator);
      });

      it('should be an AsyncIterator object', () => {
        instance.should.be.an.instanceof(AsyncIterator);
      });

      it('should be an EventEmitter object', () => {
        instance.should.be.an.instanceof(EventEmitter);
      });
    });

    describe('the result when called through `wrap` and a TransformIterator option', () => {
      let instance;
      before(() => { instance = wrap(null, { autoStart: false }); });

      it('should be an TransformIterator object', () => {
        instance.should.be.an.instanceof(TransformIterator);
      });

      it('should be an AsyncIterator object', () => {
        instance.should.be.an.instanceof(AsyncIterator);
      });

      it('should be an EventEmitter object', () => {
        instance.should.be.an.instanceof(EventEmitter);
      });
    });
  });

  describe('A TransformIterator', () => {
    it('disallows setting a falsy object as source', () => {
      const iterator = new TransformIterator();
      (() => { iterator.source = null; })
        .should.throw('Invalid source: null');
    });

    it('disallows setting an object without `read` function as source', () => {
      const iterator = new TransformIterator();
      (() => { iterator.source = { read: 1, on() { /* */ } }; })
        .should.throw('Invalid source: [object Object]');
    });

    it('disallows setting an object without `on` function as source', () => {
      const iterator = new TransformIterator();
      (() => { iterator.source = { on: 1, read() { /* */ } }; })
        .should.throw('Invalid source: [object Object]');
    });

    it('disallows setting another source after one has been set', () => {
      const iterator = new TransformIterator();
      iterator.source = new EmptyIterator();
      (() => { iterator.source = new EmptyIterator(); })
        .should.throw('The source cannot be changed after it has been set');
    });

    it('allows setting the source through the first argument', () => {
      const source = new EmptyIterator(),
            iterator = new TransformIterator(source);
      iterator.source.should.equal(source);
    });

    it('allows setting the source through an options hash as first argument', () => {
      const source = new EmptyIterator(),
            iterator = new TransformIterator({ source });
      iterator.source.should.equal(source);
    });

    it('allows setting the source through an options hash as second argument', () => {
      const source = new EmptyIterator(),
            iterator = new TransformIterator(null, { source });
      iterator.source.should.equal(source);
    });

    it('gives precedence to a source as first argument', () => {
      const sourceA = new EmptyIterator(),
            sourceB = new EmptyIterator(),
            iterator = new TransformIterator(sourceA, { source: sourceB });
      iterator.source.should.equal(sourceA);
    });

    it('does not allow setting a source that already has a destination', () => {
      const source = new EmptyIterator(),
            iteratorA = new TransformIterator(),
            iteratorB = new TransformIterator();
      (() => { iteratorA.source = source; })
        .should.not.throw();
      (() => { iteratorB.source = source; })
        .should.throw('The source already has a destination');
    });
  });

  describe('A TransformIterator without source', () => {
    let iterator;
    before(() => {
      iterator = new TransformIterator();
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before closing', () => {
      it('should have undefined as `source` property', () => {
        expect(iterator.source).to.be.undefined;
      });

      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });

    describe('after closing', () => {
      before(() => {
        iterator.close();
      });

      it('should have undefined as `source` property', () => {
        expect(iterator.source).to.be.undefined;
      });

      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator initialized with an empty source', () => {
    let iterator, source;
    before(() => {
      iterator = new TransformIterator(source = new EmptyIterator());
      captureEvents(iterator, 'readable', 'end');
      expect(source._events).to.not.contain.key('data');
      expect(source._events).to.not.contain.key('readable');
      expect(source._events).to.not.contain.key('end');
    });

    it('should expose the source in the `source` property', () => {
      iterator.source.should.equal(source);
    });

    it('should not have emitted the `readable` event', () => {
      iterator._eventCounts.readable.should.equal(0);
    });

    it('should have emitted the `end` event', () => {
      iterator._eventCounts.end.should.equal(1);
    });

    it('should have ended', () => {
      iterator.ended.should.be.true;
    });

    it('should not be readable', () => {
      iterator.readable.should.be.false;
    });

    it('should return null when read is called', () => {
      expect(iterator.read()).to.be.null;
    });
  });

  describe('A TransformIterator initialized with a source that ends asynchronously', () => {
    let iterator, source;
    before(() => {
      iterator = new TransformIterator(source = new AsyncIterator());
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the source ends', () => {
      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when read is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });

    describe('when the source emits a `readable` event (but does not actually contain items)', () => {
      before(() => { source.emit('readable'); });

      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when read is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });

    describe('after the source ends', () => {
      before(() => { source.close(); });

      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when read is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator with a one-item source', () => {
    let iterator, source;
    before(() => {
      iterator = new TransformIterator(source = new ArrayIterator(['a']));
      captureEvents(iterator, 'readable', 'end');
      sinon.spy(source, 'read');
      // intentionally break source cleanup to verify whether destination does it
      source._terminate = function () { this._changeState(AsyncIterator.ENDED); };
    });

    describe('before reading an item', () => {
      it('should have called `read` on the source', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading an item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the original item', () => {
        item.should.equal('a');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });

      it('should not leave `readable` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'readable').should.equal(0);
      });

      it('should not leave `end` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'end').should.equal(0);
      });

      it('should remove itself as destination from the source', () => {
        expect(source[DESTINATION]).to.be.undefined;
      });
    });
  });

  describe('A TransformIterator that synchronously transforms a two-item source', () => {
    let iterator, source;
    before(() => {
      iterator = new TransformIterator(source = new ArrayIterator(['a', 'b', 'c']));
      iterator._transform = function (item, done) {
        this._push(`${item}1`);
        this._push(`${item}2`);
        done();
      };
      captureEvents(iterator, 'readable', 'end');
      sinon.spy(source, 'read');
      // intentionally break source cleanup to verify whether destination does it
      source._terminate = function () { this._changeState(AsyncIterator.ENDED); };
    });

    describe('before reading an item', () => {
      it('should have called `read` on the source', () => {
        source.read.should.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading one item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the transformed item', () => {
        item.should.equal('a1');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading the remaining items', () => {
      const items = [];
      before(() => {
        for (let i = 0; i < 5; i++)
          items.push(iterator.read());
      });

      it('should have read the transformed items', () => {
        items.should.deep.equal(['a2', 'b1', 'b2', 'c1', 'c2']);
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });

      it('should not leave `readable` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'readable').should.equal(0);
      });

      it('should not leave `end` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'end').should.equal(0);
      });

      it('should remove itself as destination from the source', () => {
        expect(source[DESTINATION]).to.be.undefined;
      });
    });
  });

  describe('A TransformIterator that asynchronously transforms a two-item source', () => {
    let iterator, source;
    before(() => {
      iterator = new TransformIterator(source = new ArrayIterator(['a', 'b', 'c']));
      iterator._transform = function (item, done) {
        scheduleTask(() => {
          iterator._push(`${item}1`);
          iterator._push(`${item}2`);
          done();
        });
      };
      captureEvents(iterator, 'readable', 'end');
      sinon.spy(source, 'read');
      // intentionally break source cleanup to verify whether destination does it
      source._terminate = function () { this._changeState(AsyncIterator.ENDED); };
    });

    describe('before reading an item', () => {
      it('should have called `read` on the source', () => {
        source.read.should.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading one item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the transformed item', () => {
        item.should.equal('a1');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading the remaining items', () => {
      const items = [];
      before(() => {
        for (let i = 0; i < 5; i++)
          items.push(iterator.read());
      });

      it('should have read the transformed items', () => {
        items.should.deep.equal(['a2', 'b1', 'b2', 'c1', 'c2']);
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });

      it('should not leave `readable` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'readable').should.equal(0);
      });

      it('should not leave `end` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'end').should.equal(0);
      });

      it('should remove itself as destination from the source', () => {
        expect(source[DESTINATION]).to.be.undefined;
      });
    });
  });

  describe('A TransformIterator that synchronously transforms a three-item source but asynchronously completes', () => {
    let iterator, source;
    before(() => {
      let i = 0;
      source = new ArrayIterator(['a', 'b', 'c']);
      iterator = new TransformIterator(source);
      iterator._transform = sinon.spy(function (item, done) {
        this._push(item + (++i));
        scheduleTask(done);
      });
    });

    describe('when reading items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should execute the transform function on all items in order', () => {
        items.should.deep.equal(['a1', 'b2', 'c3']);
      });

      it('should have called _transform once for each item', () => {
        iterator._transform.should.have.been.calledThrice;
      });

      it('should have called _transform function with the iterator as `this`', () => {
        iterator._transform.alwaysCalledOn(iterator).should.be.true;
      });
    });
  });

  describe('A TransformIterator with a promise to a source', () => {
    let iterator, source, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      sinon.spy(source, 'read');
      sinon.spy(sourcePromise, 'then');
      iterator = new TransformIterator(sourcePromise);
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the promise resolves', () => {
      it('should have called `then` on the promise', () => {
        sourcePromise.then.should.have.been.calledOnce;
      });

      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });
    });

    describe('after the promise resolves', () => {
      before(() => resolvePromise(source));

      it('should have called `read` on the source', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading an item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the original item', () => {
        item.should.equal('a');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator with a promise and without autoStart', () => {
    let iterator, source, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      sinon.spy(source, 'read');
      sinon.spy(sourcePromise, 'then');
      iterator = new TransformIterator(sourcePromise, { autoStart: false });
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the promise resolves', () => {
      it('does not allow setting another source', () => {
        (() => { iterator.source = {}; })
          .should.throw('The source cannot be changed after it has been set');
      });

      it('should not have called `then` on the promise', () => {
        sourcePromise.then.should.not.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after calling read', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should not have returned an item', () => {
        expect(item).to.be.null;
      });

      it('should have called `then` on the promise', () => {
        sourcePromise.then.should.have.been.calledOnce;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });
    });

    describe('after the promise resolves', () => {
      before(() => resolvePromise(source));

      it('should have called `read` on the source', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted another `readable` event', () => {
        iterator._eventCounts.readable.should.equal(2);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading an item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the original item', () => {
        item.should.equal('a');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(2);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator with a promise that is rejected', () => {
    let iterator, error, errorHandler;
    before(() => {
      error = new Error('source creation error');
      const rejected = Promise.resolve().then(() => { throw error; });
      iterator = new TransformIterator(rejected);
      iterator.on('error', errorHandler = sinon.stub());
    });

    it('should emit the error', () => {
      errorHandler.should.have.been.calledOnce;
      errorHandler.should.have.been.calledWith(error);
    });
  });

  describe('A TransformIterator with a promise that resolves after closing', () => {
    let iterator, source, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      sinon.spy(source, 'read');
      sinon.spy(sourcePromise, 'then');
      iterator = new TransformIterator(sourcePromise);
      captureEvents(iterator, 'readable', 'end');
    });

    describe('after closing and resolving', () => {
      before(() => {
        iterator.close();
        resolvePromise(source);
      });

      it('should not have called read on the source', () => {
        source.read.should.not.have.been.called;
      });
    });

    describe('after calling read', () => {
      before(() => { iterator.read(); });

      it('should not have called read on the source', () => {
        source.read.should.not.have.been.called;
      });
    });
  });

  describe('A TransformIterator with a source creation function', () => {
    let iterator, source, createSource;
    before(() => {
      source = new ArrayIterator(['a']);
      sinon.spy(source, 'read');
      createSource = sinon.spy(() => source);
      iterator = new TransformIterator(createSource);
      captureEvents(iterator, 'readable', 'end');
    });

    describe('after construction', () => {
      it('should have called the creation function', () => {
        createSource.should.have.been.calledOnce;
      });

      it('should have called `read` on the source', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });

      it('does not allow setting another source', () => {
        (() => { iterator.source = {}; })
          .should.throw('The source cannot be changed after it has been set');
      });
    });

    describe('after reading an item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the original item', () => {
        item.should.equal('a');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator with a source creation function returning a promise', () => {
    let iterator, source, createSource, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sinon.spy(source, 'read');
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      createSource = sinon.spy(() => sourcePromise);
      iterator = new TransformIterator(createSource);
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the source is created', () => {
      it('should have called the creation function', () => {
        createSource.should.have.been.calledOnce;
      });

      it('should not have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(0);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('does not allow setting another source', () => {
        (() => { iterator.source = {}; })
          .should.throw('The source cannot be changed after it has been set');
      });
    });

    describe('after the promise resolves', () => {
      before(() => resolvePromise(source));

      it('should have called `read` on the source', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading an item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the original item', () => {
        item.should.equal('a');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator with a source creation function returning a slow promise', () => {
    let iterator, source, createSource, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sinon.spy(source, 'read');
      sinon.spy(source, 'destroy');
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      createSource = sinon.spy(() => sourcePromise);
      iterator = new TransformIterator(createSource);
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the source is created', () => {
      it('should allow destruction', () => {
        iterator.destroy();
        iterator.done.should.equal(true);
      });
    });

    describe('after the promise resolves', () => {
      before(() => resolvePromise(source));

      it('should destroy the source', () => {
        source.destroy.should.have.been.calledOnce;
      });
    });
  });

  describe('A TransformIterator with a source creation function returning a slow promise without destroy source', () => {
    let iterator, source, createSource, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sinon.spy(source, 'read');
      sinon.spy(source, 'destroy');
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      createSource = sinon.spy(() => sourcePromise);
      iterator = new TransformIterator(createSource, { destroySource: false });
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the source is created', () => {
      it('should allow destruction', () => {
        iterator.destroy();
        iterator.done.should.equal(true);
      });
    });

    describe('after the promise resolves', () => {
      before(() => resolvePromise(source));

      it('should not destroy the source', () => {
        source.destroy.should.not.have.been.called;
      });
    });
  });

  describe('A TransformIterator with a source creation function and without autoStart', () => {
    let iterator, source, createSource, sourcePromise, resolvePromise;
    before(() => {
      source = new ArrayIterator(['a']);
      sinon.spy(source, 'read');
      sourcePromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      createSource = sinon.spy(() => sourcePromise);
      iterator = new TransformIterator({ autoStart: false, source: createSource });
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before the promise resolves', () => {
      it('does not allow setting another source', () => {
        (() => { iterator.source = {}; })
          .should.throw('The source cannot be changed after it has been set');
      });

      it('should not have called the function', () => {
        createSource.should.not.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after calling read', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should not have returned an item', () => {
        expect(item).to.be.null;
      });

      it('should have called the function', () => {
        createSource.should.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });
    });

    describe('after the promise resolves', () => {
      before(() => resolvePromise(source));

      it('should have called `read` on the source', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted another `readable` event', () => {
        iterator._eventCounts.readable.should.equal(2);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });
    });

    describe('after reading an item', () => {
      let item;
      before(() => { item = iterator.read(); });

      it('should have read the original item', () => {
        item.should.equal('a');
      });

      it('should not have emitted the `readable` event anymore', () => {
        iterator._eventCounts.readable.should.equal(2);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should return null when `read` is called', () => {
        expect(iterator.read()).to.be.null;
      });
    });
  });

  describe('A TransformIterator with destroySource set to its default', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([1, 2, 3]);
      iterator = new TransformIterator(source, { autoStart: false });
    });

    describe('after being closed', () => {
      before(done => {
        iterator.read();
        iterator.close();
        iterator.on('end', done);
      });

      it('should have destroyed the source', () => {
        expect(source).to.have.property('destroyed', true);
      });
    });
  });

  describe('A TransformIterator with destroySource set to false', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([1, 2, 3]);
      iterator = new TransformIterator(source, { autoStart: false, destroySource: false });
    });

    describe('after being closed', () => {
      before(done => {
        iterator.read();
        iterator.close();
        iterator.on('end', done);
      });

      it('should not have destroyed the source', () => {
        expect(source).to.have.property('destroyed', false);
      });
    });
  });

  describe('A TransformIterator with a source that errors', () => {
    let iterator, source, errorHandler;
    before(() => {
      source = new AsyncIterator();
      iterator = new TransformIterator(source);
      iterator.on('error', errorHandler = sinon.stub());
    });

    describe('before an error occurs', () => {
      it('should not have emitted any error', () => {
        errorHandler.should.not.have.been.called;
      });
    });

    describe('after a first error occurs', () => {
      let error1;
      before(() => {
        errorHandler.reset();
        source.emit('error', error1 = new Error('error1'));
      });

      it('should re-emit the error', () => {
        errorHandler.should.have.been.calledOnce;
        errorHandler.should.have.been.calledWith(error1);
      });
    });

    describe('after a second error occurs', () => {
      let error2;
      before(() => {
        errorHandler.reset();
        source.emit('error', error2 = new Error('error2'));
      });

      it('should re-emit the error', () => {
        errorHandler.should.have.been.calledOnce;
        errorHandler.should.have.been.calledWith(error2);
      });
    });

    describe('after the source has ended and errors again', () => {
      before(done => {
        errorHandler.reset();
        source.close();
        iterator.on('end', () => {
          function noop() { /* */ }
          source.on('error', noop); // avoid triggering the default error handler
          source.emit('error', new Error('error3'));
          source.removeListener('error', noop);
          done();
        });
      });

      it('should not re-emit the error', () => {
        errorHandler.should.not.have.been.called;
      });

      it('should not leave any error handlers attached', () => {
        source.listenerCount('error').should.equal(0);
      });
    });
  });

  describe('A TransformIterator that skips many items', () => {
    let iterator, source, i = 1;
    before(() => {
      source = new AsyncIterator();
      source.read = sinon.spy(() => i++);
      iterator = new TransformIterator(source);
      iterator._transform = function (item, done) {
        if (item % 10 === 0)
          this._push(item);
        done();
      };
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before reading an item', () => {
      it('should have called `read` on the source', () => {
        source.read.should.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });

    describe('after reading a first item', () => {
      let item;
      before(() => {
        item = iterator.read();
      });

      it('should read the correct item', () => {
        item.should.equal(10);
      });

      it('should have called `read` on the source until it had sufficient items', () => {
        source.read.should.have.callCount(50);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });

    describe('after reading a second item', () => {
      let item;
      before(() => {
        item = iterator.read();
      });

      it('should read the correct item', () => {
        item.should.equal(20);
      });

      it('should have called `read` on the source until it had sufficient items', () => {
        source.read.should.have.callCount(60);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });
  });

  describe('A TransformIterator that closes during the tranformation', () => {
    let iterator, source;
    before(() => {
      source = new AsyncIterator();
      source.read = sinon.spy(() => 1);
      iterator = new TransformIterator(source);
      iterator._transform = function (item, done) {
        this._push(item);
        this.close();
        done();
      };
      captureEvents(iterator, 'readable', 'end');
    });

    describe('before reading an item', () => {
      it('should have called `read` on the source', () => {
        source.read.should.have.been.called;
      });

      it('should have emitted the `readable` event', () => {
        iterator._eventCounts.readable.should.equal(1);
      });

      it('should not have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(0);
      });

      it('should be readable', () => {
        iterator.readable.should.be.true;
      });

      it('should not have ended', () => {
        iterator.ended.should.be.false;
      });
    });

    describe('after reading a first item', () => {
      let item;
      before(() => {
        item = iterator.read();
      });

      it('should read the correct item', () => {
        item.should.equal(1);
      });

      it('should have called `read` on the source only once', () => {
        source.read.should.have.been.calledOnce;
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });

      it('should not leave `readable` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'readable').should.equal(0);
      });

      it('should not leave `end` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'end').should.equal(0);
      });

      it('should not leave `error` listeners on the source', () => {
        EventEmitter.listenerCount(source, 'error').should.equal(0);
      });
    });
  });

  describe('A TransformIterator with optional set to false', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([1, 2, 3, 4, 5, 6]);
      iterator = new TransformIterator(source, { optional: false });
      iterator._transform = function (item, done) {
        if (item % 3 !== 0)
          this._push(`t${item}`);
        done();
      };
    });

    describe('when reading items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should return items not transformed into null', () => {
        items.should.deep.equal(['t1', 't2', 't4', 't5']);
      });
    });
  });

  describe('A TransformIterator with optional set to true', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([1, 2, 3, 4, 5, 6]);
      iterator = new TransformIterator(source, { optional: true });
      iterator._transform = function (item, done) {
        if (item % 3 !== 0)
          this._push(`t${item}`);
        done();
      };
    });

    describe('when reading items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should return the transformed items, or if none, the item itself', () => {
        items.should.deep.equal(['t1', 't2', 3, 't4', 't5', 6]);
      });
    });
  });

  describe('A TransformIterator that pushes via the callback', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([1, 2, 3, 4, 5, 6]);
      iterator = new TransformIterator(source);
      iterator._transform = function (item, done, push) {
        push(`t${item}`);
        done();
      };
    });

    describe('when reading items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should return the transformed items', () => {
        items.should.deep.equal(['t1', 't2', 't3', 't4', 't5', 't6']);
      });
    });
  });

  describe('A TransformIterator that does not transform items', () => {
    let iterator, source;
    before(done => {
      source = new ArrayIterator([1, 2, 3]);
      sinon.spy(source, 'read');
      iterator = new TransformIterator(source, { autoStart: false });
      captureEvents(iterator, 'readable', 'end');
      scheduleTask(done);
    });

    describe('when reading items synchronously', () => {
      const items = [];
      before(() => {
        let item;
        while ((item = iterator.read()) !== null)
          items.push(item);
      });

      it('should return all items', () => {
        items.should.deep.equal([1, 2, 3]);
      });

      it('should have read the items directly from the source', () => {
        source.read.should.have.callCount(4);
        iterator._buffer.length.should.equal(0);
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });
    });

    describe('after the source has ended', () => {
      before(done => {
        if (iterator.ended)
          done();
        else
          iterator.on('end', done);
      });

      it('should have emitted the `end` event', () => {
        iterator._eventCounts.end.should.equal(1);
      });

      it('should not have read the source again', () => {
        source.read.should.have.callCount(4);
      });
    });
  });

  describe('A TransformIterator that does not transform items with a pending fill', () => {
    let source;
    const items = [];
    before(done => {
      const sourceItems = [1];
      source = new AsyncIterator();
      source.read = sinon.spy(() => {
        if (sourceItems.length > 0)
          return sourceItems.shift();
        source.readable = false;
        return null;
      });
      source.readable = true;
      // The fill that pushes the only item schedules another fill, since the buffer is not half full
      const iterator = new TransformIterator(source);
      iterator.once('readable', () => {
        let item;
        while ((item = iterator.read()) !== null)
          items.push(item);
        setImmediate(done);
      });
    });

    it('should return the item', () => {
      items.should.deep.equal([1]);
    });

    it('should not read the source again after it returned null', () => {
      source.read.should.have.callCount(3);
    });
  });

  describe('A TransformIterator that does not transform items of a source that is not always readable', () => {
    let iterator, source;
    const sourceItems = [1, 2];
    before(done => {
      source = new AsyncIterator();
      source.read = sinon.spy(() => {
        if (sourceItems.length > 0)
          return sourceItems.shift();
        source.readable = false;
        return null;
      });
      source.readable = true;
      iterator = new TransformIterator(source);
      iterator.once('readable', done);
    });

    describe('after reading all items', () => {
      const items = [];
      before(done => {
        let item;
        while ((item = iterator.read()) !== null)
          items.push(item);
        scheduleTask(done);
      });

      it('should have returned all items', () => {
        items.should.deep.equal([1, 2]);
      });

      it('should not be readable', () => {
        iterator.readable.should.be.false;
      });

      it('should not read the source in vain after it returned null', () => {
        source.read.should.have.callCount(4);
      });
    });

    describe('after the source has new items', () => {
      const items = [];
      before(done => {
        sourceItems.push(3, 4);
        source.readable = true;
        iterator.once('readable', () => {
          let item;
          while ((item = iterator.read()) !== null)
            items.push(item);
          done();
        });
      });

      it('should return the new items', () => {
        items.should.deep.equal([3, 4]);
      });
    });

    describe('when reading a new item before the source emits `readable`', () => {
      let item, sourceReads, readableEvents = 0;
      before(done => {
        iterator.on('readable', () => readableEvents++);
        sourceItems.push(5);
        source.readable = true;
        sourceReads = source.read.callCount;
        item = iterator.read();
        sourceReads = source.read.callCount - sourceReads;
        setImmediate(done);
      });

      it('should not return the new item yet', () => {
        expect(item).to.be.null;
      });

      it('should not have read the source', () => {
        sourceReads.should.equal(0);
      });

      it('should have become readable once the source emitted `readable`', () => {
        readableEvents.should.equal(1);
      });

      it('should return the new item', () => {
        iterator.read().should.equal(5);
      });
    });

    describe('after the source ends', () => {
      before(done => {
        iterator.on('end', done);
        source.close();
      });

      it('should have ended', () => {
        iterator.ended.should.be.true;
      });
    });
  });

  describe('A TransformIterator that does not transform items, read before its buffer is filled', () => {
    let iterator, item, readableEvents = 0;
    before(done => {
      iterator = new TransformIterator(new ArrayIterator([1, 2]));
      iterator.on('readable', () => readableEvents++);
      // Read after initialization, which schedules the first fill
      scheduleTask(() => {
        item = iterator.read();
        setImmediate(done);
      });
    });

    it('should return the first item', () => {
      item.should.equal(1);
    });

    it('should have become readable', () => {
      readableEvents.should.equal(1);
    });

    it('should return the second item', () => {
      iterator.read().should.equal(2);
    });
  });

  describe('A TransformIterator that does not transform items with buffered items', () => {
    let iterator, source;
    before(done => {
      source = new ArrayIterator([1, 2, 3, 4, 5, 6, 7, 8]);
      iterator = new TransformIterator(source);
      iterator.once('readable', done);
    });

    describe('after reading a buffered item', () => {
      let item;
      before(done => {
        item = iterator.read();
        scheduleTask(done);
      });

      it('should return the first item', () => {
        item.should.equal(1);
      });

      it('should not have refilled the buffer', () => {
        iterator._buffer.length.should.equal(3);
      });
    });

    describe('after reading beyond the buffered items', () => {
      const items = [];
      before(() => {
        for (let i = 0; i < 5; i++)
          items.push(iterator.read());
      });

      it('should return the next items', () => {
        items.should.deep.equal([2, 3, 4, 5, 6]);
      });

      it('should have read the items after the buffered items directly from the source', () => {
        iterator._buffer.length.should.equal(0);
      });
    });
  });

  describe('A TransformIterator that starts transforming items after reading buffered items', () => {
    let iterator;
    const items = [];
    before(done => {
      iterator = new TransformIterator(new ArrayIterator([1, 2, 3, 4, 5, 6, 7, 8]));
      iterator.once('readable', () => {
        items.push(iterator.read());
        iterator._transform = (item, next, push) => {
          push(item * 10);
          next();
        };
        iterator.on('data', item => items.push(item));
        iterator.on('end', done);
      });
    });

    it('should transform the items that were not buffered yet', () => {
      items.should.deep.equal([1, 2, 3, 4, 50, 60, 70, 80]);
    });
  });

  describe('A TransformIterator that does not transform items with a buffer larger than the default', () => {
    let iterator, source;
    before(done => {
      source = new ArrayIterator([1, 2, 3, 4, 5, 6, 7, 8]);
      iterator = new TransformIterator(source, { maxBufferSize: 6 });
      iterator.once('readable', done);
    });

    describe('after reading a buffered item', () => {
      let item;
      before(done => {
        item = iterator.read();
        scheduleTask(done);
      });

      it('should return the first item', () => {
        item.should.equal(1);
      });

      it('should have refilled the buffer', () => {
        iterator._buffer.length.should.equal(6);
      });
    });
  });

  describe('A TransformIterator that synchronously transforms items', () => {
    let iterator, source;
    before(done => {
      source = new ArrayIterator([1, 2, 3, 4, 5, 6]);
      iterator = new TransformIterator(source, { autoStart: false });
      iterator._transform = sinon.spy((item, next, push) => {
        push(item * 2);
        next();
      });
      scheduleTask(done);
    });

    describe('after a first read', () => {
      before(done => {
        expect(iterator.read()).to.be.null;
        scheduleTask(done);
      });

      it('should have transformed items until the buffer was full in a single task', () => {
        iterator._transform.should.have.callCount(4);
      });
    });

    describe('when reading all items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should return the transformed items', () => {
        items.should.deep.equal([2, 4, 6, 8, 10, 12]);
      });
    });
  });

  describe('A TransformIterator that synchronously transforms items without pushing them', () => {
    let iterator, transform;
    before(done => {
      transform = sinon.spy((item, next) => next());
      iterator = new TransformIterator(new ArrayIterator(new Array(250).fill(0)), { autoStart: false });
      iterator._transform = transform;
      scheduleTask(done);
    });

    describe('after a first read', () => {
      // Later tasks can run before the tests, so the counts are taken within tasks
      const callCounts = [];
      before(done => {
        expect(iterator.read()).to.be.null;
        scheduleTask(() => {
          callCounts.push(transform.callCount);
          scheduleTask(() => {
            callCounts.push(transform.callCount);
            done();
          });
        });
      });

      it('should have transformed 100 items in a single task', () => {
        callCounts[0].should.equal(100);
      });

      it('should have transformed 100 more items in the next task', () => {
        callCounts[1].should.equal(200);
      });
    });

    describe('after the source ends', () => {
      before(done => {
        if (iterator.done)
          done();
        else
          iterator.on('end', done);
      });

      it('should have transformed all items', () => {
        transform.should.have.callCount(250);
      });
    });
  });

  describe('A TransformIterator that pushes items differently', () => {
    let iterator, source;
    before(() => {
      source = new ArrayIterator([1, 2, 3]);
      iterator = new TransformIterator(source);
      iterator._push = function (item) {
        BufferedIterator.prototype._push.call(this, item * 10);
      };
    });

    describe('when reading items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should return the items it pushed', () => {
        items.should.deep.equal([10, 20, 30]);
      });
    });
  });

  describe('A TransformIterator that transforms items without a source', () => {
    let iterator;
    before(() => {
      let i = 0;
      iterator = new TransformIterator();
      iterator._readAndTransform = function (next, done) {
        if (i < 6) {
          this._push(i++);
          next();
        }
        else {
          this.close();
          done();
        }
      };
    });

    describe('when reading items', () => {
      const items = [];
      before(done => {
        iterator.on('data', item => { items.push(item); });
        iterator.on('end', done);
      });

      it('should return all items', () => {
        items.should.deep.equal([0, 1, 2, 3, 4, 5]);
      });
    });
  });

  describe('Two transformers in sequence with autostart', () => {
    let source, transform1, transform2, callback;
    before(() => {
      source = new ArrayIterator([]);
      transform1 = new TransformIterator(source);
      transform2 = new TransformIterator(transform1);
      callback = sinon.spy();
      transform2.on('end', callback);
    });

    describe('before attaching a data listener', () => {
      it('should have emitted the end event', () => {
        callback.should.have.been.called;
      });
    });
  });

  describe('Two transformers in sequence without autostart', () => {
    let source, transform1, transform2, callback;
    before(() => {
      source = new ArrayIterator([]);
      transform1 = new TransformIterator(source, { autoStart: false });
      transform2 = new TransformIterator(transform1, { autoStart: false });
      callback = sinon.spy();
      transform2.on('end', callback);
    });

    describe('before attaching a data listener', () => {
      it('should not have emitted the end event', () => {
        callback.should.not.have.been.called;
      });
    });

    describe('after attaching a data listener', () => {
      before(() => {
        transform2.on('data', sinon.spy());
      });

      it('should have emitted the end event', () => {
        callback.should.have.been.called;
      });
    });
  });
});
