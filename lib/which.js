/*jshint node:true*/
'use strict';

var fs = require('fs');
var path = require('path');

/**
 * Find an executable in the PATH
 *
 * @param {String} name executable name
 * @param {Function} callback callback with signature (err, path)
 * @private
 */
module.exports = function which(name, callback) {
  var isWindows = process.platform === 'win32';
  // Windows also looks in the current directory first; we do not, so that a file placed there is never run by surprise
  var dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  var extensions = isWindows ? (process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').split(';') : [''];

  if (isWindows && path.extname(name)) {
    extensions.unshift('');
  }

  var candidates = [];
  dirs.forEach(function(dir) {
    extensions.forEach(function(ext) {
      candidates.push(path.join(dir.replace(/^"(.*)"$/, '$1'), name + ext));
    });
  });

  (function next(index) {
    if (index === candidates.length) {
      return callback(new Error('not found: ' + name));
    }

    var candidate = candidates[index];
    fs.stat(candidate, function(err, stats) {
      if (err || !stats.isFile()) {
        return next(index + 1);
      }

      fs.access(candidate, isWindows ? fs.constants.F_OK : fs.constants.X_OK, function(err) {
        if (err) {
          return next(index + 1);
        }
        callback(null, candidate);
      });
    });
  })(0);
};
