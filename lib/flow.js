/*jshint node:true*/
'use strict';

/*
 * The two control flow helpers this library needs, so it does not have to depend on a package for them.
 */

/**
 * Run tasks one after the other, passing the results of each one to the next
 *
 * @param {Function[]} tasks functions called with (...results, next)
 * @param {Function} callback called once with (err) or (null, ...results)
 * @private
 */
exports.waterfall = function(tasks, callback) {
  function run(index, args) {
    if (index === tasks.length) {
      return callback.apply(null, [null].concat(args));
    }

    var called = false;
    tasks[index].apply(null, args.concat(function(err) {
      if (called) {
        return;
      }
      called = true;

      if (err) {
        return callback(err);
      }

      var results = [].slice.call(arguments, 1);
      setImmediate(function() { run(index + 1, results); });
    }));
  }

  run(0, []);
};


/**
 * Run an iterator on all items in parallel
 *
 * @param {Array} items
 * @param {Function} iterator function called with (item, done)
 * @param {Function} callback called once with the first error, or without arguments when all items are done
 * @private
 */
exports.each = function(items, iterator, callback) {
  var pending = items.length;
  var ended = false;

  if (!pending) {
    return callback();
  }

  items.forEach(function(item) {
    iterator(item, function(err) {
      if (ended) {
        return;
      }

      if (err || --pending === 0) {
        ended = true;
        callback(err);
      }
    });
  });
};
