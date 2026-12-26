var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from3, except, desc) => {
  if (from3 && typeof from3 === "object" || typeof from3 === "function") {
    for (let key of __getOwnPropNames(from3))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from3[key], enumerable: !(desc = __getOwnPropDesc(from3, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i = decorators.length - 1, decorator; i >= 0; i--)
    if (decorator = decorators[i])
      result = (kind ? decorator(target, key, result) : decorator(result)) || result;
  if (kind && result) __defProp(target, key, result);
  return result;
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isFunction.js
var require_isFunction = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isFunction.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isFunction = void 0;
    function isFunction(value) {
      return typeof value === "function";
    }
    exports2.isFunction = isFunction;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/createErrorClass.js
var require_createErrorClass = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/createErrorClass.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createErrorClass = void 0;
    function createErrorClass(createImpl) {
      var _super = function(instance) {
        Error.call(instance);
        instance.stack = new Error().stack;
      };
      var ctorFunc = createImpl(_super);
      ctorFunc.prototype = Object.create(Error.prototype);
      ctorFunc.prototype.constructor = ctorFunc;
      return ctorFunc;
    }
    exports2.createErrorClass = createErrorClass;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/UnsubscriptionError.js
var require_UnsubscriptionError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/UnsubscriptionError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.UnsubscriptionError = void 0;
    var createErrorClass_1 = require_createErrorClass();
    exports2.UnsubscriptionError = createErrorClass_1.createErrorClass(function(_super) {
      return function UnsubscriptionErrorImpl(errors) {
        _super(this);
        this.message = errors ? errors.length + " errors occurred during unsubscription:\n" + errors.map(function(err, i) {
          return i + 1 + ") " + err.toString();
        }).join("\n  ") : "";
        this.name = "UnsubscriptionError";
        this.errors = errors;
      };
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/arrRemove.js
var require_arrRemove = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/arrRemove.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.arrRemove = void 0;
    function arrRemove(arr, item) {
      if (arr) {
        var index = arr.indexOf(item);
        0 <= index && arr.splice(index, 1);
      }
    }
    exports2.arrRemove = arrRemove;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Subscription.js
var require_Subscription = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Subscription.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isSubscription = exports2.EMPTY_SUBSCRIPTION = exports2.Subscription = void 0;
    var isFunction_1 = require_isFunction();
    var UnsubscriptionError_1 = require_UnsubscriptionError();
    var arrRemove_1 = require_arrRemove();
    var Subscription = (function() {
      function Subscription2(initialTeardown) {
        this.initialTeardown = initialTeardown;
        this.closed = false;
        this._parentage = null;
        this._finalizers = null;
      }
      Subscription2.prototype.unsubscribe = function() {
        var e_1, _a, e_2, _b;
        var errors;
        if (!this.closed) {
          this.closed = true;
          var _parentage = this._parentage;
          if (_parentage) {
            this._parentage = null;
            if (Array.isArray(_parentage)) {
              try {
                for (var _parentage_1 = __values(_parentage), _parentage_1_1 = _parentage_1.next(); !_parentage_1_1.done; _parentage_1_1 = _parentage_1.next()) {
                  var parent_1 = _parentage_1_1.value;
                  parent_1.remove(this);
                }
              } catch (e_1_1) {
                e_1 = { error: e_1_1 };
              } finally {
                try {
                  if (_parentage_1_1 && !_parentage_1_1.done && (_a = _parentage_1.return)) _a.call(_parentage_1);
                } finally {
                  if (e_1) throw e_1.error;
                }
              }
            } else {
              _parentage.remove(this);
            }
          }
          var initialFinalizer = this.initialTeardown;
          if (isFunction_1.isFunction(initialFinalizer)) {
            try {
              initialFinalizer();
            } catch (e) {
              errors = e instanceof UnsubscriptionError_1.UnsubscriptionError ? e.errors : [e];
            }
          }
          var _finalizers = this._finalizers;
          if (_finalizers) {
            this._finalizers = null;
            try {
              for (var _finalizers_1 = __values(_finalizers), _finalizers_1_1 = _finalizers_1.next(); !_finalizers_1_1.done; _finalizers_1_1 = _finalizers_1.next()) {
                var finalizer = _finalizers_1_1.value;
                try {
                  execFinalizer(finalizer);
                } catch (err) {
                  errors = errors !== null && errors !== void 0 ? errors : [];
                  if (err instanceof UnsubscriptionError_1.UnsubscriptionError) {
                    errors = __spreadArray(__spreadArray([], __read(errors)), __read(err.errors));
                  } else {
                    errors.push(err);
                  }
                }
              }
            } catch (e_2_1) {
              e_2 = { error: e_2_1 };
            } finally {
              try {
                if (_finalizers_1_1 && !_finalizers_1_1.done && (_b = _finalizers_1.return)) _b.call(_finalizers_1);
              } finally {
                if (e_2) throw e_2.error;
              }
            }
          }
          if (errors) {
            throw new UnsubscriptionError_1.UnsubscriptionError(errors);
          }
        }
      };
      Subscription2.prototype.add = function(teardown) {
        var _a;
        if (teardown && teardown !== this) {
          if (this.closed) {
            execFinalizer(teardown);
          } else {
            if (teardown instanceof Subscription2) {
              if (teardown.closed || teardown._hasParent(this)) {
                return;
              }
              teardown._addParent(this);
            }
            (this._finalizers = (_a = this._finalizers) !== null && _a !== void 0 ? _a : []).push(teardown);
          }
        }
      };
      Subscription2.prototype._hasParent = function(parent) {
        var _parentage = this._parentage;
        return _parentage === parent || Array.isArray(_parentage) && _parentage.includes(parent);
      };
      Subscription2.prototype._addParent = function(parent) {
        var _parentage = this._parentage;
        this._parentage = Array.isArray(_parentage) ? (_parentage.push(parent), _parentage) : _parentage ? [_parentage, parent] : parent;
      };
      Subscription2.prototype._removeParent = function(parent) {
        var _parentage = this._parentage;
        if (_parentage === parent) {
          this._parentage = null;
        } else if (Array.isArray(_parentage)) {
          arrRemove_1.arrRemove(_parentage, parent);
        }
      };
      Subscription2.prototype.remove = function(teardown) {
        var _finalizers = this._finalizers;
        _finalizers && arrRemove_1.arrRemove(_finalizers, teardown);
        if (teardown instanceof Subscription2) {
          teardown._removeParent(this);
        }
      };
      Subscription2.EMPTY = (function() {
        var empty = new Subscription2();
        empty.closed = true;
        return empty;
      })();
      return Subscription2;
    })();
    exports2.Subscription = Subscription;
    exports2.EMPTY_SUBSCRIPTION = Subscription.EMPTY;
    function isSubscription(value) {
      return value instanceof Subscription || value && "closed" in value && isFunction_1.isFunction(value.remove) && isFunction_1.isFunction(value.add) && isFunction_1.isFunction(value.unsubscribe);
    }
    exports2.isSubscription = isSubscription;
    function execFinalizer(finalizer) {
      if (isFunction_1.isFunction(finalizer)) {
        finalizer();
      } else {
        finalizer.unsubscribe();
      }
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/config.js
var require_config = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/config.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.config = void 0;
    exports2.config = {
      onUnhandledError: null,
      onStoppedNotification: null,
      Promise: void 0,
      useDeprecatedSynchronousErrorHandling: false,
      useDeprecatedNextContext: false
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/timeoutProvider.js
var require_timeoutProvider = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/timeoutProvider.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.timeoutProvider = void 0;
    exports2.timeoutProvider = {
      setTimeout: function(handler, timeout) {
        var args = [];
        for (var _i = 2; _i < arguments.length; _i++) {
          args[_i - 2] = arguments[_i];
        }
        var delegate = exports2.timeoutProvider.delegate;
        if (delegate === null || delegate === void 0 ? void 0 : delegate.setTimeout) {
          return delegate.setTimeout.apply(delegate, __spreadArray([handler, timeout], __read(args)));
        }
        return setTimeout.apply(void 0, __spreadArray([handler, timeout], __read(args)));
      },
      clearTimeout: function(handle) {
        var delegate = exports2.timeoutProvider.delegate;
        return ((delegate === null || delegate === void 0 ? void 0 : delegate.clearTimeout) || clearTimeout)(handle);
      },
      delegate: void 0
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/reportUnhandledError.js
var require_reportUnhandledError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/reportUnhandledError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.reportUnhandledError = void 0;
    var config_1 = require_config();
    var timeoutProvider_1 = require_timeoutProvider();
    function reportUnhandledError(err) {
      timeoutProvider_1.timeoutProvider.setTimeout(function() {
        var onUnhandledError = config_1.config.onUnhandledError;
        if (onUnhandledError) {
          onUnhandledError(err);
        } else {
          throw err;
        }
      });
    }
    exports2.reportUnhandledError = reportUnhandledError;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/noop.js
var require_noop = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/noop.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.noop = void 0;
    function noop() {
    }
    exports2.noop = noop;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/NotificationFactories.js
var require_NotificationFactories = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/NotificationFactories.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createNotification = exports2.nextNotification = exports2.errorNotification = exports2.COMPLETE_NOTIFICATION = void 0;
    exports2.COMPLETE_NOTIFICATION = (function() {
      return createNotification("C", void 0, void 0);
    })();
    function errorNotification(error) {
      return createNotification("E", void 0, error);
    }
    exports2.errorNotification = errorNotification;
    function nextNotification(value) {
      return createNotification("N", value, void 0);
    }
    exports2.nextNotification = nextNotification;
    function createNotification(kind, value, error) {
      return {
        kind,
        value,
        error
      };
    }
    exports2.createNotification = createNotification;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/errorContext.js
var require_errorContext = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/errorContext.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.captureError = exports2.errorContext = void 0;
    var config_1 = require_config();
    var context = null;
    function errorContext(cb) {
      if (config_1.config.useDeprecatedSynchronousErrorHandling) {
        var isRoot = !context;
        if (isRoot) {
          context = { errorThrown: false, error: null };
        }
        cb();
        if (isRoot) {
          var _a = context, errorThrown = _a.errorThrown, error = _a.error;
          context = null;
          if (errorThrown) {
            throw error;
          }
        }
      } else {
        cb();
      }
    }
    exports2.errorContext = errorContext;
    function captureError(err) {
      if (config_1.config.useDeprecatedSynchronousErrorHandling && context) {
        context.errorThrown = true;
        context.error = err;
      }
    }
    exports2.captureError = captureError;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Subscriber.js
var require_Subscriber = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Subscriber.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.EMPTY_OBSERVER = exports2.SafeSubscriber = exports2.Subscriber = void 0;
    var isFunction_1 = require_isFunction();
    var Subscription_1 = require_Subscription();
    var config_1 = require_config();
    var reportUnhandledError_1 = require_reportUnhandledError();
    var noop_1 = require_noop();
    var NotificationFactories_1 = require_NotificationFactories();
    var timeoutProvider_1 = require_timeoutProvider();
    var errorContext_1 = require_errorContext();
    var Subscriber = (function(_super) {
      __extends(Subscriber2, _super);
      function Subscriber2(destination) {
        var _this = _super.call(this) || this;
        _this.isStopped = false;
        if (destination) {
          _this.destination = destination;
          if (Subscription_1.isSubscription(destination)) {
            destination.add(_this);
          }
        } else {
          _this.destination = exports2.EMPTY_OBSERVER;
        }
        return _this;
      }
      Subscriber2.create = function(next, error, complete) {
        return new SafeSubscriber(next, error, complete);
      };
      Subscriber2.prototype.next = function(value) {
        if (this.isStopped) {
          handleStoppedNotification(NotificationFactories_1.nextNotification(value), this);
        } else {
          this._next(value);
        }
      };
      Subscriber2.prototype.error = function(err) {
        if (this.isStopped) {
          handleStoppedNotification(NotificationFactories_1.errorNotification(err), this);
        } else {
          this.isStopped = true;
          this._error(err);
        }
      };
      Subscriber2.prototype.complete = function() {
        if (this.isStopped) {
          handleStoppedNotification(NotificationFactories_1.COMPLETE_NOTIFICATION, this);
        } else {
          this.isStopped = true;
          this._complete();
        }
      };
      Subscriber2.prototype.unsubscribe = function() {
        if (!this.closed) {
          this.isStopped = true;
          _super.prototype.unsubscribe.call(this);
          this.destination = null;
        }
      };
      Subscriber2.prototype._next = function(value) {
        this.destination.next(value);
      };
      Subscriber2.prototype._error = function(err) {
        try {
          this.destination.error(err);
        } finally {
          this.unsubscribe();
        }
      };
      Subscriber2.prototype._complete = function() {
        try {
          this.destination.complete();
        } finally {
          this.unsubscribe();
        }
      };
      return Subscriber2;
    })(Subscription_1.Subscription);
    exports2.Subscriber = Subscriber;
    var _bind = Function.prototype.bind;
    function bind(fn, thisArg) {
      return _bind.call(fn, thisArg);
    }
    var ConsumerObserver = (function() {
      function ConsumerObserver2(partialObserver) {
        this.partialObserver = partialObserver;
      }
      ConsumerObserver2.prototype.next = function(value) {
        var partialObserver = this.partialObserver;
        if (partialObserver.next) {
          try {
            partialObserver.next(value);
          } catch (error) {
            handleUnhandledError(error);
          }
        }
      };
      ConsumerObserver2.prototype.error = function(err) {
        var partialObserver = this.partialObserver;
        if (partialObserver.error) {
          try {
            partialObserver.error(err);
          } catch (error) {
            handleUnhandledError(error);
          }
        } else {
          handleUnhandledError(err);
        }
      };
      ConsumerObserver2.prototype.complete = function() {
        var partialObserver = this.partialObserver;
        if (partialObserver.complete) {
          try {
            partialObserver.complete();
          } catch (error) {
            handleUnhandledError(error);
          }
        }
      };
      return ConsumerObserver2;
    })();
    var SafeSubscriber = (function(_super) {
      __extends(SafeSubscriber2, _super);
      function SafeSubscriber2(observerOrNext, error, complete) {
        var _this = _super.call(this) || this;
        var partialObserver;
        if (isFunction_1.isFunction(observerOrNext) || !observerOrNext) {
          partialObserver = {
            next: observerOrNext !== null && observerOrNext !== void 0 ? observerOrNext : void 0,
            error: error !== null && error !== void 0 ? error : void 0,
            complete: complete !== null && complete !== void 0 ? complete : void 0
          };
        } else {
          var context_1;
          if (_this && config_1.config.useDeprecatedNextContext) {
            context_1 = Object.create(observerOrNext);
            context_1.unsubscribe = function() {
              return _this.unsubscribe();
            };
            partialObserver = {
              next: observerOrNext.next && bind(observerOrNext.next, context_1),
              error: observerOrNext.error && bind(observerOrNext.error, context_1),
              complete: observerOrNext.complete && bind(observerOrNext.complete, context_1)
            };
          } else {
            partialObserver = observerOrNext;
          }
        }
        _this.destination = new ConsumerObserver(partialObserver);
        return _this;
      }
      return SafeSubscriber2;
    })(Subscriber);
    exports2.SafeSubscriber = SafeSubscriber;
    function handleUnhandledError(error) {
      if (config_1.config.useDeprecatedSynchronousErrorHandling) {
        errorContext_1.captureError(error);
      } else {
        reportUnhandledError_1.reportUnhandledError(error);
      }
    }
    function defaultErrorHandler(err) {
      throw err;
    }
    function handleStoppedNotification(notification, subscriber) {
      var onStoppedNotification = config_1.config.onStoppedNotification;
      onStoppedNotification && timeoutProvider_1.timeoutProvider.setTimeout(function() {
        return onStoppedNotification(notification, subscriber);
      });
    }
    exports2.EMPTY_OBSERVER = {
      closed: true,
      next: noop_1.noop,
      error: defaultErrorHandler,
      complete: noop_1.noop
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/symbol/observable.js
var require_observable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/symbol/observable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.observable = void 0;
    exports2.observable = (function() {
      return typeof Symbol === "function" && Symbol.observable || "@@observable";
    })();
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/identity.js
var require_identity = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/identity.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.identity = void 0;
    function identity(x) {
      return x;
    }
    exports2.identity = identity;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/pipe.js
var require_pipe = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/pipe.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.pipeFromArray = exports2.pipe = void 0;
    var identity_1 = require_identity();
    function pipe() {
      var fns = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        fns[_i] = arguments[_i];
      }
      return pipeFromArray(fns);
    }
    exports2.pipe = pipe;
    function pipeFromArray(fns) {
      if (fns.length === 0) {
        return identity_1.identity;
      }
      if (fns.length === 1) {
        return fns[0];
      }
      return function piped(input) {
        return fns.reduce(function(prev, fn) {
          return fn(prev);
        }, input);
      };
    }
    exports2.pipeFromArray = pipeFromArray;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Observable.js
var require_Observable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Observable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.Observable = void 0;
    var Subscriber_1 = require_Subscriber();
    var Subscription_1 = require_Subscription();
    var observable_1 = require_observable();
    var pipe_1 = require_pipe();
    var config_1 = require_config();
    var isFunction_1 = require_isFunction();
    var errorContext_1 = require_errorContext();
    var Observable3 = (function() {
      function Observable4(subscribe) {
        if (subscribe) {
          this._subscribe = subscribe;
        }
      }
      Observable4.prototype.lift = function(operator) {
        var observable = new Observable4();
        observable.source = this;
        observable.operator = operator;
        return observable;
      };
      Observable4.prototype.subscribe = function(observerOrNext, error, complete) {
        var _this = this;
        var subscriber = isSubscriber(observerOrNext) ? observerOrNext : new Subscriber_1.SafeSubscriber(observerOrNext, error, complete);
        errorContext_1.errorContext(function() {
          var _a = _this, operator = _a.operator, source = _a.source;
          subscriber.add(operator ? operator.call(subscriber, source) : source ? _this._subscribe(subscriber) : _this._trySubscribe(subscriber));
        });
        return subscriber;
      };
      Observable4.prototype._trySubscribe = function(sink) {
        try {
          return this._subscribe(sink);
        } catch (err) {
          sink.error(err);
        }
      };
      Observable4.prototype.forEach = function(next, promiseCtor) {
        var _this = this;
        promiseCtor = getPromiseCtor(promiseCtor);
        return new promiseCtor(function(resolve, reject) {
          var subscriber = new Subscriber_1.SafeSubscriber({
            next: function(value) {
              try {
                next(value);
              } catch (err) {
                reject(err);
                subscriber.unsubscribe();
              }
            },
            error: reject,
            complete: resolve
          });
          _this.subscribe(subscriber);
        });
      };
      Observable4.prototype._subscribe = function(subscriber) {
        var _a;
        return (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber);
      };
      Observable4.prototype[observable_1.observable] = function() {
        return this;
      };
      Observable4.prototype.pipe = function() {
        var operations = [];
        for (var _i = 0; _i < arguments.length; _i++) {
          operations[_i] = arguments[_i];
        }
        return pipe_1.pipeFromArray(operations)(this);
      };
      Observable4.prototype.toPromise = function(promiseCtor) {
        var _this = this;
        promiseCtor = getPromiseCtor(promiseCtor);
        return new promiseCtor(function(resolve, reject) {
          var value;
          _this.subscribe(function(x) {
            return value = x;
          }, function(err) {
            return reject(err);
          }, function() {
            return resolve(value);
          });
        });
      };
      Observable4.create = function(subscribe) {
        return new Observable4(subscribe);
      };
      return Observable4;
    })();
    exports2.Observable = Observable3;
    function getPromiseCtor(promiseCtor) {
      var _a;
      return (_a = promiseCtor !== null && promiseCtor !== void 0 ? promiseCtor : config_1.config.Promise) !== null && _a !== void 0 ? _a : Promise;
    }
    function isObserver(value) {
      return value && isFunction_1.isFunction(value.next) && isFunction_1.isFunction(value.error) && isFunction_1.isFunction(value.complete);
    }
    function isSubscriber(value) {
      return value && value instanceof Subscriber_1.Subscriber || isObserver(value) && Subscription_1.isSubscription(value);
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/lift.js
var require_lift = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/lift.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.operate = exports2.hasLift = void 0;
    var isFunction_1 = require_isFunction();
    function hasLift(source) {
      return isFunction_1.isFunction(source === null || source === void 0 ? void 0 : source.lift);
    }
    exports2.hasLift = hasLift;
    function operate(init) {
      return function(source) {
        if (hasLift(source)) {
          return source.lift(function(liftedSource) {
            try {
              return init(liftedSource, this);
            } catch (err) {
              this.error(err);
            }
          });
        }
        throw new TypeError("Unable to lift unknown Observable type");
      };
    }
    exports2.operate = operate;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/OperatorSubscriber.js
var require_OperatorSubscriber = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/OperatorSubscriber.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.OperatorSubscriber = exports2.createOperatorSubscriber = void 0;
    var Subscriber_1 = require_Subscriber();
    function createOperatorSubscriber(destination, onNext, onComplete, onError, onFinalize) {
      return new OperatorSubscriber(destination, onNext, onComplete, onError, onFinalize);
    }
    exports2.createOperatorSubscriber = createOperatorSubscriber;
    var OperatorSubscriber = (function(_super) {
      __extends(OperatorSubscriber2, _super);
      function OperatorSubscriber2(destination, onNext, onComplete, onError, onFinalize, shouldUnsubscribe) {
        var _this = _super.call(this, destination) || this;
        _this.onFinalize = onFinalize;
        _this.shouldUnsubscribe = shouldUnsubscribe;
        _this._next = onNext ? function(value) {
          try {
            onNext(value);
          } catch (err) {
            destination.error(err);
          }
        } : _super.prototype._next;
        _this._error = onError ? function(err) {
          try {
            onError(err);
          } catch (err2) {
            destination.error(err2);
          } finally {
            this.unsubscribe();
          }
        } : _super.prototype._error;
        _this._complete = onComplete ? function() {
          try {
            onComplete();
          } catch (err) {
            destination.error(err);
          } finally {
            this.unsubscribe();
          }
        } : _super.prototype._complete;
        return _this;
      }
      OperatorSubscriber2.prototype.unsubscribe = function() {
        var _a;
        if (!this.shouldUnsubscribe || this.shouldUnsubscribe()) {
          var closed_1 = this.closed;
          _super.prototype.unsubscribe.call(this);
          !closed_1 && ((_a = this.onFinalize) === null || _a === void 0 ? void 0 : _a.call(this));
        }
      };
      return OperatorSubscriber2;
    })(Subscriber_1.Subscriber);
    exports2.OperatorSubscriber = OperatorSubscriber;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/refCount.js
var require_refCount = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/refCount.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.refCount = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function refCount() {
      return lift_1.operate(function(source, subscriber) {
        var connection = null;
        source._refCount++;
        var refCounter = OperatorSubscriber_1.createOperatorSubscriber(subscriber, void 0, void 0, void 0, function() {
          if (!source || source._refCount <= 0 || 0 < --source._refCount) {
            connection = null;
            return;
          }
          var sharedConnection = source._connection;
          var conn = connection;
          connection = null;
          if (sharedConnection && (!conn || sharedConnection === conn)) {
            sharedConnection.unsubscribe();
          }
          subscriber.unsubscribe();
        });
        source.subscribe(refCounter);
        if (!refCounter.closed) {
          connection = source.connect();
        }
      });
    }
    exports2.refCount = refCount;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/ConnectableObservable.js
var require_ConnectableObservable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/ConnectableObservable.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ConnectableObservable = void 0;
    var Observable_1 = require_Observable();
    var Subscription_1 = require_Subscription();
    var refCount_1 = require_refCount();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var lift_1 = require_lift();
    var ConnectableObservable = (function(_super) {
      __extends(ConnectableObservable2, _super);
      function ConnectableObservable2(source, subjectFactory) {
        var _this = _super.call(this) || this;
        _this.source = source;
        _this.subjectFactory = subjectFactory;
        _this._subject = null;
        _this._refCount = 0;
        _this._connection = null;
        if (lift_1.hasLift(source)) {
          _this.lift = source.lift;
        }
        return _this;
      }
      ConnectableObservable2.prototype._subscribe = function(subscriber) {
        return this.getSubject().subscribe(subscriber);
      };
      ConnectableObservable2.prototype.getSubject = function() {
        var subject = this._subject;
        if (!subject || subject.isStopped) {
          this._subject = this.subjectFactory();
        }
        return this._subject;
      };
      ConnectableObservable2.prototype._teardown = function() {
        this._refCount = 0;
        var _connection = this._connection;
        this._subject = this._connection = null;
        _connection === null || _connection === void 0 ? void 0 : _connection.unsubscribe();
      };
      ConnectableObservable2.prototype.connect = function() {
        var _this = this;
        var connection = this._connection;
        if (!connection) {
          connection = this._connection = new Subscription_1.Subscription();
          var subject_1 = this.getSubject();
          connection.add(this.source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subject_1, void 0, function() {
            _this._teardown();
            subject_1.complete();
          }, function(err) {
            _this._teardown();
            subject_1.error(err);
          }, function() {
            return _this._teardown();
          })));
          if (connection.closed) {
            this._connection = null;
            connection = Subscription_1.Subscription.EMPTY;
          }
        }
        return connection;
      };
      ConnectableObservable2.prototype.refCount = function() {
        return refCount_1.refCount()(this);
      };
      return ConnectableObservable2;
    })(Observable_1.Observable);
    exports2.ConnectableObservable = ConnectableObservable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/performanceTimestampProvider.js
var require_performanceTimestampProvider = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/performanceTimestampProvider.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.performanceTimestampProvider = void 0;
    exports2.performanceTimestampProvider = {
      now: function() {
        return (exports2.performanceTimestampProvider.delegate || performance).now();
      },
      delegate: void 0
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/animationFrameProvider.js
var require_animationFrameProvider = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/animationFrameProvider.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.animationFrameProvider = void 0;
    var Subscription_1 = require_Subscription();
    exports2.animationFrameProvider = {
      schedule: function(callback) {
        var request = requestAnimationFrame;
        var cancel = cancelAnimationFrame;
        var delegate = exports2.animationFrameProvider.delegate;
        if (delegate) {
          request = delegate.requestAnimationFrame;
          cancel = delegate.cancelAnimationFrame;
        }
        var handle = request(function(timestamp) {
          cancel = void 0;
          callback(timestamp);
        });
        return new Subscription_1.Subscription(function() {
          return cancel === null || cancel === void 0 ? void 0 : cancel(handle);
        });
      },
      requestAnimationFrame: function() {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
          args[_i] = arguments[_i];
        }
        var delegate = exports2.animationFrameProvider.delegate;
        return ((delegate === null || delegate === void 0 ? void 0 : delegate.requestAnimationFrame) || requestAnimationFrame).apply(void 0, __spreadArray([], __read(args)));
      },
      cancelAnimationFrame: function() {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
          args[_i] = arguments[_i];
        }
        var delegate = exports2.animationFrameProvider.delegate;
        return ((delegate === null || delegate === void 0 ? void 0 : delegate.cancelAnimationFrame) || cancelAnimationFrame).apply(void 0, __spreadArray([], __read(args)));
      },
      delegate: void 0
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/dom/animationFrames.js
var require_animationFrames = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/dom/animationFrames.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.animationFrames = void 0;
    var Observable_1 = require_Observable();
    var performanceTimestampProvider_1 = require_performanceTimestampProvider();
    var animationFrameProvider_1 = require_animationFrameProvider();
    function animationFrames(timestampProvider) {
      return timestampProvider ? animationFramesFactory(timestampProvider) : DEFAULT_ANIMATION_FRAMES;
    }
    exports2.animationFrames = animationFrames;
    function animationFramesFactory(timestampProvider) {
      return new Observable_1.Observable(function(subscriber) {
        var provider = timestampProvider || performanceTimestampProvider_1.performanceTimestampProvider;
        var start = provider.now();
        var id = 0;
        var run = function() {
          if (!subscriber.closed) {
            id = animationFrameProvider_1.animationFrameProvider.requestAnimationFrame(function(timestamp) {
              id = 0;
              var now = provider.now();
              subscriber.next({
                timestamp: timestampProvider ? now : timestamp,
                elapsed: now - start
              });
              run();
            });
          }
        };
        run();
        return function() {
          if (id) {
            animationFrameProvider_1.animationFrameProvider.cancelAnimationFrame(id);
          }
        };
      });
    }
    var DEFAULT_ANIMATION_FRAMES = animationFramesFactory();
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/ObjectUnsubscribedError.js
var require_ObjectUnsubscribedError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/ObjectUnsubscribedError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ObjectUnsubscribedError = void 0;
    var createErrorClass_1 = require_createErrorClass();
    exports2.ObjectUnsubscribedError = createErrorClass_1.createErrorClass(function(_super) {
      return function ObjectUnsubscribedErrorImpl() {
        _super(this);
        this.name = "ObjectUnsubscribedError";
        this.message = "object unsubscribed";
      };
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Subject.js
var require_Subject = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Subject.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AnonymousSubject = exports2.Subject = void 0;
    var Observable_1 = require_Observable();
    var Subscription_1 = require_Subscription();
    var ObjectUnsubscribedError_1 = require_ObjectUnsubscribedError();
    var arrRemove_1 = require_arrRemove();
    var errorContext_1 = require_errorContext();
    var Subject = (function(_super) {
      __extends(Subject2, _super);
      function Subject2() {
        var _this = _super.call(this) || this;
        _this.closed = false;
        _this.currentObservers = null;
        _this.observers = [];
        _this.isStopped = false;
        _this.hasError = false;
        _this.thrownError = null;
        return _this;
      }
      Subject2.prototype.lift = function(operator) {
        var subject = new AnonymousSubject(this, this);
        subject.operator = operator;
        return subject;
      };
      Subject2.prototype._throwIfClosed = function() {
        if (this.closed) {
          throw new ObjectUnsubscribedError_1.ObjectUnsubscribedError();
        }
      };
      Subject2.prototype.next = function(value) {
        var _this = this;
        errorContext_1.errorContext(function() {
          var e_1, _a;
          _this._throwIfClosed();
          if (!_this.isStopped) {
            if (!_this.currentObservers) {
              _this.currentObservers = Array.from(_this.observers);
            }
            try {
              for (var _b = __values(_this.currentObservers), _c = _b.next(); !_c.done; _c = _b.next()) {
                var observer = _c.value;
                observer.next(value);
              }
            } catch (e_1_1) {
              e_1 = { error: e_1_1 };
            } finally {
              try {
                if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
              } finally {
                if (e_1) throw e_1.error;
              }
            }
          }
        });
      };
      Subject2.prototype.error = function(err) {
        var _this = this;
        errorContext_1.errorContext(function() {
          _this._throwIfClosed();
          if (!_this.isStopped) {
            _this.hasError = _this.isStopped = true;
            _this.thrownError = err;
            var observers = _this.observers;
            while (observers.length) {
              observers.shift().error(err);
            }
          }
        });
      };
      Subject2.prototype.complete = function() {
        var _this = this;
        errorContext_1.errorContext(function() {
          _this._throwIfClosed();
          if (!_this.isStopped) {
            _this.isStopped = true;
            var observers = _this.observers;
            while (observers.length) {
              observers.shift().complete();
            }
          }
        });
      };
      Subject2.prototype.unsubscribe = function() {
        this.isStopped = this.closed = true;
        this.observers = this.currentObservers = null;
      };
      Object.defineProperty(Subject2.prototype, "observed", {
        get: function() {
          var _a;
          return ((_a = this.observers) === null || _a === void 0 ? void 0 : _a.length) > 0;
        },
        enumerable: false,
        configurable: true
      });
      Subject2.prototype._trySubscribe = function(subscriber) {
        this._throwIfClosed();
        return _super.prototype._trySubscribe.call(this, subscriber);
      };
      Subject2.prototype._subscribe = function(subscriber) {
        this._throwIfClosed();
        this._checkFinalizedStatuses(subscriber);
        return this._innerSubscribe(subscriber);
      };
      Subject2.prototype._innerSubscribe = function(subscriber) {
        var _this = this;
        var _a = this, hasError = _a.hasError, isStopped = _a.isStopped, observers = _a.observers;
        if (hasError || isStopped) {
          return Subscription_1.EMPTY_SUBSCRIPTION;
        }
        this.currentObservers = null;
        observers.push(subscriber);
        return new Subscription_1.Subscription(function() {
          _this.currentObservers = null;
          arrRemove_1.arrRemove(observers, subscriber);
        });
      };
      Subject2.prototype._checkFinalizedStatuses = function(subscriber) {
        var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, isStopped = _a.isStopped;
        if (hasError) {
          subscriber.error(thrownError);
        } else if (isStopped) {
          subscriber.complete();
        }
      };
      Subject2.prototype.asObservable = function() {
        var observable = new Observable_1.Observable();
        observable.source = this;
        return observable;
      };
      Subject2.create = function(destination, source) {
        return new AnonymousSubject(destination, source);
      };
      return Subject2;
    })(Observable_1.Observable);
    exports2.Subject = Subject;
    var AnonymousSubject = (function(_super) {
      __extends(AnonymousSubject2, _super);
      function AnonymousSubject2(destination, source) {
        var _this = _super.call(this) || this;
        _this.destination = destination;
        _this.source = source;
        return _this;
      }
      AnonymousSubject2.prototype.next = function(value) {
        var _a, _b;
        (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.next) === null || _b === void 0 ? void 0 : _b.call(_a, value);
      };
      AnonymousSubject2.prototype.error = function(err) {
        var _a, _b;
        (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.error) === null || _b === void 0 ? void 0 : _b.call(_a, err);
      };
      AnonymousSubject2.prototype.complete = function() {
        var _a, _b;
        (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.complete) === null || _b === void 0 ? void 0 : _b.call(_a);
      };
      AnonymousSubject2.prototype._subscribe = function(subscriber) {
        var _a, _b;
        return (_b = (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber)) !== null && _b !== void 0 ? _b : Subscription_1.EMPTY_SUBSCRIPTION;
      };
      return AnonymousSubject2;
    })(Subject);
    exports2.AnonymousSubject = AnonymousSubject;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/BehaviorSubject.js
var require_BehaviorSubject = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/BehaviorSubject.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.BehaviorSubject = void 0;
    var Subject_1 = require_Subject();
    var BehaviorSubject = (function(_super) {
      __extends(BehaviorSubject2, _super);
      function BehaviorSubject2(_value) {
        var _this = _super.call(this) || this;
        _this._value = _value;
        return _this;
      }
      Object.defineProperty(BehaviorSubject2.prototype, "value", {
        get: function() {
          return this.getValue();
        },
        enumerable: false,
        configurable: true
      });
      BehaviorSubject2.prototype._subscribe = function(subscriber) {
        var subscription = _super.prototype._subscribe.call(this, subscriber);
        !subscription.closed && subscriber.next(this._value);
        return subscription;
      };
      BehaviorSubject2.prototype.getValue = function() {
        var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, _value = _a._value;
        if (hasError) {
          throw thrownError;
        }
        this._throwIfClosed();
        return _value;
      };
      BehaviorSubject2.prototype.next = function(value) {
        _super.prototype.next.call(this, this._value = value);
      };
      return BehaviorSubject2;
    })(Subject_1.Subject);
    exports2.BehaviorSubject = BehaviorSubject;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/dateTimestampProvider.js
var require_dateTimestampProvider = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/dateTimestampProvider.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.dateTimestampProvider = void 0;
    exports2.dateTimestampProvider = {
      now: function() {
        return (exports2.dateTimestampProvider.delegate || Date).now();
      },
      delegate: void 0
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/ReplaySubject.js
var require_ReplaySubject = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/ReplaySubject.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ReplaySubject = void 0;
    var Subject_1 = require_Subject();
    var dateTimestampProvider_1 = require_dateTimestampProvider();
    var ReplaySubject = (function(_super) {
      __extends(ReplaySubject2, _super);
      function ReplaySubject2(_bufferSize, _windowTime, _timestampProvider) {
        if (_bufferSize === void 0) {
          _bufferSize = Infinity;
        }
        if (_windowTime === void 0) {
          _windowTime = Infinity;
        }
        if (_timestampProvider === void 0) {
          _timestampProvider = dateTimestampProvider_1.dateTimestampProvider;
        }
        var _this = _super.call(this) || this;
        _this._bufferSize = _bufferSize;
        _this._windowTime = _windowTime;
        _this._timestampProvider = _timestampProvider;
        _this._buffer = [];
        _this._infiniteTimeWindow = true;
        _this._infiniteTimeWindow = _windowTime === Infinity;
        _this._bufferSize = Math.max(1, _bufferSize);
        _this._windowTime = Math.max(1, _windowTime);
        return _this;
      }
      ReplaySubject2.prototype.next = function(value) {
        var _a = this, isStopped = _a.isStopped, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow, _timestampProvider = _a._timestampProvider, _windowTime = _a._windowTime;
        if (!isStopped) {
          _buffer.push(value);
          !_infiniteTimeWindow && _buffer.push(_timestampProvider.now() + _windowTime);
        }
        this._trimBuffer();
        _super.prototype.next.call(this, value);
      };
      ReplaySubject2.prototype._subscribe = function(subscriber) {
        this._throwIfClosed();
        this._trimBuffer();
        var subscription = this._innerSubscribe(subscriber);
        var _a = this, _infiniteTimeWindow = _a._infiniteTimeWindow, _buffer = _a._buffer;
        var copy = _buffer.slice();
        for (var i = 0; i < copy.length && !subscriber.closed; i += _infiniteTimeWindow ? 1 : 2) {
          subscriber.next(copy[i]);
        }
        this._checkFinalizedStatuses(subscriber);
        return subscription;
      };
      ReplaySubject2.prototype._trimBuffer = function() {
        var _a = this, _bufferSize = _a._bufferSize, _timestampProvider = _a._timestampProvider, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow;
        var adjustedBufferSize = (_infiniteTimeWindow ? 1 : 2) * _bufferSize;
        _bufferSize < Infinity && adjustedBufferSize < _buffer.length && _buffer.splice(0, _buffer.length - adjustedBufferSize);
        if (!_infiniteTimeWindow) {
          var now = _timestampProvider.now();
          var last = 0;
          for (var i = 1; i < _buffer.length && _buffer[i] <= now; i += 2) {
            last = i;
          }
          last && _buffer.splice(0, last + 1);
        }
      };
      return ReplaySubject2;
    })(Subject_1.Subject);
    exports2.ReplaySubject = ReplaySubject;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/AsyncSubject.js
var require_AsyncSubject = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/AsyncSubject.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AsyncSubject = void 0;
    var Subject_1 = require_Subject();
    var AsyncSubject = (function(_super) {
      __extends(AsyncSubject2, _super);
      function AsyncSubject2() {
        var _this = _super !== null && _super.apply(this, arguments) || this;
        _this._value = null;
        _this._hasValue = false;
        _this._isComplete = false;
        return _this;
      }
      AsyncSubject2.prototype._checkFinalizedStatuses = function(subscriber) {
        var _a = this, hasError = _a.hasError, _hasValue = _a._hasValue, _value = _a._value, thrownError = _a.thrownError, isStopped = _a.isStopped, _isComplete = _a._isComplete;
        if (hasError) {
          subscriber.error(thrownError);
        } else if (isStopped || _isComplete) {
          _hasValue && subscriber.next(_value);
          subscriber.complete();
        }
      };
      AsyncSubject2.prototype.next = function(value) {
        if (!this.isStopped) {
          this._value = value;
          this._hasValue = true;
        }
      };
      AsyncSubject2.prototype.complete = function() {
        var _a = this, _hasValue = _a._hasValue, _value = _a._value, _isComplete = _a._isComplete;
        if (!_isComplete) {
          this._isComplete = true;
          _hasValue && _super.prototype.next.call(this, _value);
          _super.prototype.complete.call(this);
        }
      };
      return AsyncSubject2;
    })(Subject_1.Subject);
    exports2.AsyncSubject = AsyncSubject;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/Action.js
var require_Action = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/Action.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.Action = void 0;
    var Subscription_1 = require_Subscription();
    var Action = (function(_super) {
      __extends(Action2, _super);
      function Action2(scheduler, work) {
        return _super.call(this) || this;
      }
      Action2.prototype.schedule = function(state, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        return this;
      };
      return Action2;
    })(Subscription_1.Subscription);
    exports2.Action = Action;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/intervalProvider.js
var require_intervalProvider = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/intervalProvider.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.intervalProvider = void 0;
    exports2.intervalProvider = {
      setInterval: function(handler, timeout) {
        var args = [];
        for (var _i = 2; _i < arguments.length; _i++) {
          args[_i - 2] = arguments[_i];
        }
        var delegate = exports2.intervalProvider.delegate;
        if (delegate === null || delegate === void 0 ? void 0 : delegate.setInterval) {
          return delegate.setInterval.apply(delegate, __spreadArray([handler, timeout], __read(args)));
        }
        return setInterval.apply(void 0, __spreadArray([handler, timeout], __read(args)));
      },
      clearInterval: function(handle) {
        var delegate = exports2.intervalProvider.delegate;
        return ((delegate === null || delegate === void 0 ? void 0 : delegate.clearInterval) || clearInterval)(handle);
      },
      delegate: void 0
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsyncAction.js
var require_AsyncAction = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsyncAction.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AsyncAction = void 0;
    var Action_1 = require_Action();
    var intervalProvider_1 = require_intervalProvider();
    var arrRemove_1 = require_arrRemove();
    var AsyncAction = (function(_super) {
      __extends(AsyncAction2, _super);
      function AsyncAction2(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        _this.pending = false;
        return _this;
      }
      AsyncAction2.prototype.schedule = function(state, delay) {
        var _a;
        if (delay === void 0) {
          delay = 0;
        }
        if (this.closed) {
          return this;
        }
        this.state = state;
        var id = this.id;
        var scheduler = this.scheduler;
        if (id != null) {
          this.id = this.recycleAsyncId(scheduler, id, delay);
        }
        this.pending = true;
        this.delay = delay;
        this.id = (_a = this.id) !== null && _a !== void 0 ? _a : this.requestAsyncId(scheduler, this.id, delay);
        return this;
      };
      AsyncAction2.prototype.requestAsyncId = function(scheduler, _id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        return intervalProvider_1.intervalProvider.setInterval(scheduler.flush.bind(scheduler, this), delay);
      };
      AsyncAction2.prototype.recycleAsyncId = function(_scheduler, id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        if (delay != null && this.delay === delay && this.pending === false) {
          return id;
        }
        if (id != null) {
          intervalProvider_1.intervalProvider.clearInterval(id);
        }
        return void 0;
      };
      AsyncAction2.prototype.execute = function(state, delay) {
        if (this.closed) {
          return new Error("executing a cancelled action");
        }
        this.pending = false;
        var error = this._execute(state, delay);
        if (error) {
          return error;
        } else if (this.pending === false && this.id != null) {
          this.id = this.recycleAsyncId(this.scheduler, this.id, null);
        }
      };
      AsyncAction2.prototype._execute = function(state, _delay) {
        var errored = false;
        var errorValue;
        try {
          this.work(state);
        } catch (e) {
          errored = true;
          errorValue = e ? e : new Error("Scheduled action threw falsy error");
        }
        if (errored) {
          this.unsubscribe();
          return errorValue;
        }
      };
      AsyncAction2.prototype.unsubscribe = function() {
        if (!this.closed) {
          var _a = this, id = _a.id, scheduler = _a.scheduler;
          var actions = scheduler.actions;
          this.work = this.state = this.scheduler = null;
          this.pending = false;
          arrRemove_1.arrRemove(actions, this);
          if (id != null) {
            this.id = this.recycleAsyncId(scheduler, id, null);
          }
          this.delay = null;
          _super.prototype.unsubscribe.call(this);
        }
      };
      return AsyncAction2;
    })(Action_1.Action);
    exports2.AsyncAction = AsyncAction;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/Immediate.js
var require_Immediate = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/Immediate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.TestTools = exports2.Immediate = void 0;
    var nextHandle = 1;
    var resolved;
    var activeHandles = {};
    function findAndClearHandle(handle) {
      if (handle in activeHandles) {
        delete activeHandles[handle];
        return true;
      }
      return false;
    }
    exports2.Immediate = {
      setImmediate: function(cb) {
        var handle = nextHandle++;
        activeHandles[handle] = true;
        if (!resolved) {
          resolved = Promise.resolve();
        }
        resolved.then(function() {
          return findAndClearHandle(handle) && cb();
        });
        return handle;
      },
      clearImmediate: function(handle) {
        findAndClearHandle(handle);
      }
    };
    exports2.TestTools = {
      pending: function() {
        return Object.keys(activeHandles).length;
      }
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/immediateProvider.js
var require_immediateProvider = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/immediateProvider.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.immediateProvider = void 0;
    var Immediate_1 = require_Immediate();
    var setImmediate = Immediate_1.Immediate.setImmediate;
    var clearImmediate = Immediate_1.Immediate.clearImmediate;
    exports2.immediateProvider = {
      setImmediate: function() {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
          args[_i] = arguments[_i];
        }
        var delegate = exports2.immediateProvider.delegate;
        return ((delegate === null || delegate === void 0 ? void 0 : delegate.setImmediate) || setImmediate).apply(void 0, __spreadArray([], __read(args)));
      },
      clearImmediate: function(handle) {
        var delegate = exports2.immediateProvider.delegate;
        return ((delegate === null || delegate === void 0 ? void 0 : delegate.clearImmediate) || clearImmediate)(handle);
      },
      delegate: void 0
    };
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsapAction.js
var require_AsapAction = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsapAction.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AsapAction = void 0;
    var AsyncAction_1 = require_AsyncAction();
    var immediateProvider_1 = require_immediateProvider();
    var AsapAction = (function(_super) {
      __extends(AsapAction2, _super);
      function AsapAction2(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        return _this;
      }
      AsapAction2.prototype.requestAsyncId = function(scheduler, id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        if (delay !== null && delay > 0) {
          return _super.prototype.requestAsyncId.call(this, scheduler, id, delay);
        }
        scheduler.actions.push(this);
        return scheduler._scheduled || (scheduler._scheduled = immediateProvider_1.immediateProvider.setImmediate(scheduler.flush.bind(scheduler, void 0)));
      };
      AsapAction2.prototype.recycleAsyncId = function(scheduler, id, delay) {
        var _a;
        if (delay === void 0) {
          delay = 0;
        }
        if (delay != null ? delay > 0 : this.delay > 0) {
          return _super.prototype.recycleAsyncId.call(this, scheduler, id, delay);
        }
        var actions = scheduler.actions;
        if (id != null && ((_a = actions[actions.length - 1]) === null || _a === void 0 ? void 0 : _a.id) !== id) {
          immediateProvider_1.immediateProvider.clearImmediate(id);
          if (scheduler._scheduled === id) {
            scheduler._scheduled = void 0;
          }
        }
        return void 0;
      };
      return AsapAction2;
    })(AsyncAction_1.AsyncAction);
    exports2.AsapAction = AsapAction;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Scheduler.js
var require_Scheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Scheduler.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.Scheduler = void 0;
    var dateTimestampProvider_1 = require_dateTimestampProvider();
    var Scheduler = (function() {
      function Scheduler2(schedulerActionCtor, now) {
        if (now === void 0) {
          now = Scheduler2.now;
        }
        this.schedulerActionCtor = schedulerActionCtor;
        this.now = now;
      }
      Scheduler2.prototype.schedule = function(work, delay, state) {
        if (delay === void 0) {
          delay = 0;
        }
        return new this.schedulerActionCtor(this, work).schedule(state, delay);
      };
      Scheduler2.now = dateTimestampProvider_1.dateTimestampProvider.now;
      return Scheduler2;
    })();
    exports2.Scheduler = Scheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsyncScheduler.js
var require_AsyncScheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsyncScheduler.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AsyncScheduler = void 0;
    var Scheduler_1 = require_Scheduler();
    var AsyncScheduler = (function(_super) {
      __extends(AsyncScheduler2, _super);
      function AsyncScheduler2(SchedulerAction, now) {
        if (now === void 0) {
          now = Scheduler_1.Scheduler.now;
        }
        var _this = _super.call(this, SchedulerAction, now) || this;
        _this.actions = [];
        _this._active = false;
        return _this;
      }
      AsyncScheduler2.prototype.flush = function(action) {
        var actions = this.actions;
        if (this._active) {
          actions.push(action);
          return;
        }
        var error;
        this._active = true;
        do {
          if (error = action.execute(action.state, action.delay)) {
            break;
          }
        } while (action = actions.shift());
        this._active = false;
        if (error) {
          while (action = actions.shift()) {
            action.unsubscribe();
          }
          throw error;
        }
      };
      return AsyncScheduler2;
    })(Scheduler_1.Scheduler);
    exports2.AsyncScheduler = AsyncScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsapScheduler.js
var require_AsapScheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AsapScheduler.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AsapScheduler = void 0;
    var AsyncScheduler_1 = require_AsyncScheduler();
    var AsapScheduler = (function(_super) {
      __extends(AsapScheduler2, _super);
      function AsapScheduler2() {
        return _super !== null && _super.apply(this, arguments) || this;
      }
      AsapScheduler2.prototype.flush = function(action) {
        this._active = true;
        var flushId = this._scheduled;
        this._scheduled = void 0;
        var actions = this.actions;
        var error;
        action = action || actions.shift();
        do {
          if (error = action.execute(action.state, action.delay)) {
            break;
          }
        } while ((action = actions[0]) && action.id === flushId && actions.shift());
        this._active = false;
        if (error) {
          while ((action = actions[0]) && action.id === flushId && actions.shift()) {
            action.unsubscribe();
          }
          throw error;
        }
      };
      return AsapScheduler2;
    })(AsyncScheduler_1.AsyncScheduler);
    exports2.AsapScheduler = AsapScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/asap.js
var require_asap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/asap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.asap = exports2.asapScheduler = void 0;
    var AsapAction_1 = require_AsapAction();
    var AsapScheduler_1 = require_AsapScheduler();
    exports2.asapScheduler = new AsapScheduler_1.AsapScheduler(AsapAction_1.AsapAction);
    exports2.asap = exports2.asapScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/async.js
var require_async = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/async.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.async = exports2.asyncScheduler = void 0;
    var AsyncAction_1 = require_AsyncAction();
    var AsyncScheduler_1 = require_AsyncScheduler();
    exports2.asyncScheduler = new AsyncScheduler_1.AsyncScheduler(AsyncAction_1.AsyncAction);
    exports2.async = exports2.asyncScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/QueueAction.js
var require_QueueAction = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/QueueAction.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.QueueAction = void 0;
    var AsyncAction_1 = require_AsyncAction();
    var QueueAction = (function(_super) {
      __extends(QueueAction2, _super);
      function QueueAction2(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        return _this;
      }
      QueueAction2.prototype.schedule = function(state, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        if (delay > 0) {
          return _super.prototype.schedule.call(this, state, delay);
        }
        this.delay = delay;
        this.state = state;
        this.scheduler.flush(this);
        return this;
      };
      QueueAction2.prototype.execute = function(state, delay) {
        return delay > 0 || this.closed ? _super.prototype.execute.call(this, state, delay) : this._execute(state, delay);
      };
      QueueAction2.prototype.requestAsyncId = function(scheduler, id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        if (delay != null && delay > 0 || delay == null && this.delay > 0) {
          return _super.prototype.requestAsyncId.call(this, scheduler, id, delay);
        }
        scheduler.flush(this);
        return 0;
      };
      return QueueAction2;
    })(AsyncAction_1.AsyncAction);
    exports2.QueueAction = QueueAction;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/QueueScheduler.js
var require_QueueScheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/QueueScheduler.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.QueueScheduler = void 0;
    var AsyncScheduler_1 = require_AsyncScheduler();
    var QueueScheduler = (function(_super) {
      __extends(QueueScheduler2, _super);
      function QueueScheduler2() {
        return _super !== null && _super.apply(this, arguments) || this;
      }
      return QueueScheduler2;
    })(AsyncScheduler_1.AsyncScheduler);
    exports2.QueueScheduler = QueueScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/queue.js
var require_queue = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/queue.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.queue = exports2.queueScheduler = void 0;
    var QueueAction_1 = require_QueueAction();
    var QueueScheduler_1 = require_QueueScheduler();
    exports2.queueScheduler = new QueueScheduler_1.QueueScheduler(QueueAction_1.QueueAction);
    exports2.queue = exports2.queueScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AnimationFrameAction.js
var require_AnimationFrameAction = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AnimationFrameAction.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AnimationFrameAction = void 0;
    var AsyncAction_1 = require_AsyncAction();
    var animationFrameProvider_1 = require_animationFrameProvider();
    var AnimationFrameAction = (function(_super) {
      __extends(AnimationFrameAction2, _super);
      function AnimationFrameAction2(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        return _this;
      }
      AnimationFrameAction2.prototype.requestAsyncId = function(scheduler, id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        if (delay !== null && delay > 0) {
          return _super.prototype.requestAsyncId.call(this, scheduler, id, delay);
        }
        scheduler.actions.push(this);
        return scheduler._scheduled || (scheduler._scheduled = animationFrameProvider_1.animationFrameProvider.requestAnimationFrame(function() {
          return scheduler.flush(void 0);
        }));
      };
      AnimationFrameAction2.prototype.recycleAsyncId = function(scheduler, id, delay) {
        var _a;
        if (delay === void 0) {
          delay = 0;
        }
        if (delay != null ? delay > 0 : this.delay > 0) {
          return _super.prototype.recycleAsyncId.call(this, scheduler, id, delay);
        }
        var actions = scheduler.actions;
        if (id != null && id === scheduler._scheduled && ((_a = actions[actions.length - 1]) === null || _a === void 0 ? void 0 : _a.id) !== id) {
          animationFrameProvider_1.animationFrameProvider.cancelAnimationFrame(id);
          scheduler._scheduled = void 0;
        }
        return void 0;
      };
      return AnimationFrameAction2;
    })(AsyncAction_1.AsyncAction);
    exports2.AnimationFrameAction = AnimationFrameAction;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AnimationFrameScheduler.js
var require_AnimationFrameScheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/AnimationFrameScheduler.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AnimationFrameScheduler = void 0;
    var AsyncScheduler_1 = require_AsyncScheduler();
    var AnimationFrameScheduler = (function(_super) {
      __extends(AnimationFrameScheduler2, _super);
      function AnimationFrameScheduler2() {
        return _super !== null && _super.apply(this, arguments) || this;
      }
      AnimationFrameScheduler2.prototype.flush = function(action) {
        this._active = true;
        var flushId;
        if (action) {
          flushId = action.id;
        } else {
          flushId = this._scheduled;
          this._scheduled = void 0;
        }
        var actions = this.actions;
        var error;
        action = action || actions.shift();
        do {
          if (error = action.execute(action.state, action.delay)) {
            break;
          }
        } while ((action = actions[0]) && action.id === flushId && actions.shift());
        this._active = false;
        if (error) {
          while ((action = actions[0]) && action.id === flushId && actions.shift()) {
            action.unsubscribe();
          }
          throw error;
        }
      };
      return AnimationFrameScheduler2;
    })(AsyncScheduler_1.AsyncScheduler);
    exports2.AnimationFrameScheduler = AnimationFrameScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/animationFrame.js
var require_animationFrame = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/animationFrame.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.animationFrame = exports2.animationFrameScheduler = void 0;
    var AnimationFrameAction_1 = require_AnimationFrameAction();
    var AnimationFrameScheduler_1 = require_AnimationFrameScheduler();
    exports2.animationFrameScheduler = new AnimationFrameScheduler_1.AnimationFrameScheduler(AnimationFrameAction_1.AnimationFrameAction);
    exports2.animationFrame = exports2.animationFrameScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/VirtualTimeScheduler.js
var require_VirtualTimeScheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduler/VirtualTimeScheduler.js"(exports2) {
    "use strict";
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.VirtualAction = exports2.VirtualTimeScheduler = void 0;
    var AsyncAction_1 = require_AsyncAction();
    var Subscription_1 = require_Subscription();
    var AsyncScheduler_1 = require_AsyncScheduler();
    var VirtualTimeScheduler = (function(_super) {
      __extends(VirtualTimeScheduler2, _super);
      function VirtualTimeScheduler2(schedulerActionCtor, maxFrames) {
        if (schedulerActionCtor === void 0) {
          schedulerActionCtor = VirtualAction;
        }
        if (maxFrames === void 0) {
          maxFrames = Infinity;
        }
        var _this = _super.call(this, schedulerActionCtor, function() {
          return _this.frame;
        }) || this;
        _this.maxFrames = maxFrames;
        _this.frame = 0;
        _this.index = -1;
        return _this;
      }
      VirtualTimeScheduler2.prototype.flush = function() {
        var _a = this, actions = _a.actions, maxFrames = _a.maxFrames;
        var error;
        var action;
        while ((action = actions[0]) && action.delay <= maxFrames) {
          actions.shift();
          this.frame = action.delay;
          if (error = action.execute(action.state, action.delay)) {
            break;
          }
        }
        if (error) {
          while (action = actions.shift()) {
            action.unsubscribe();
          }
          throw error;
        }
      };
      VirtualTimeScheduler2.frameTimeFactor = 10;
      return VirtualTimeScheduler2;
    })(AsyncScheduler_1.AsyncScheduler);
    exports2.VirtualTimeScheduler = VirtualTimeScheduler;
    var VirtualAction = (function(_super) {
      __extends(VirtualAction2, _super);
      function VirtualAction2(scheduler, work, index) {
        if (index === void 0) {
          index = scheduler.index += 1;
        }
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        _this.index = index;
        _this.active = true;
        _this.index = scheduler.index = index;
        return _this;
      }
      VirtualAction2.prototype.schedule = function(state, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        if (Number.isFinite(delay)) {
          if (!this.id) {
            return _super.prototype.schedule.call(this, state, delay);
          }
          this.active = false;
          var action = new VirtualAction2(this.scheduler, this.work);
          this.add(action);
          return action.schedule(state, delay);
        } else {
          return Subscription_1.Subscription.EMPTY;
        }
      };
      VirtualAction2.prototype.requestAsyncId = function(scheduler, id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        this.delay = scheduler.frame + delay;
        var actions = scheduler.actions;
        actions.push(this);
        actions.sort(VirtualAction2.sortActions);
        return 1;
      };
      VirtualAction2.prototype.recycleAsyncId = function(scheduler, id, delay) {
        if (delay === void 0) {
          delay = 0;
        }
        return void 0;
      };
      VirtualAction2.prototype._execute = function(state, delay) {
        if (this.active === true) {
          return _super.prototype._execute.call(this, state, delay);
        }
      };
      VirtualAction2.sortActions = function(a, b) {
        if (a.delay === b.delay) {
          if (a.index === b.index) {
            return 0;
          } else if (a.index > b.index) {
            return 1;
          } else {
            return -1;
          }
        } else if (a.delay > b.delay) {
          return 1;
        } else {
          return -1;
        }
      };
      return VirtualAction2;
    })(AsyncAction_1.AsyncAction);
    exports2.VirtualAction = VirtualAction;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/empty.js
var require_empty = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/empty.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.empty = exports2.EMPTY = void 0;
    var Observable_1 = require_Observable();
    exports2.EMPTY = new Observable_1.Observable(function(subscriber) {
      return subscriber.complete();
    });
    function empty(scheduler) {
      return scheduler ? emptyScheduled(scheduler) : exports2.EMPTY;
    }
    exports2.empty = empty;
    function emptyScheduled(scheduler) {
      return new Observable_1.Observable(function(subscriber) {
        return scheduler.schedule(function() {
          return subscriber.complete();
        });
      });
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isScheduler.js
var require_isScheduler = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isScheduler.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isScheduler = void 0;
    var isFunction_1 = require_isFunction();
    function isScheduler(value) {
      return value && isFunction_1.isFunction(value.schedule);
    }
    exports2.isScheduler = isScheduler;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/args.js
var require_args = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/args.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.popNumber = exports2.popScheduler = exports2.popResultSelector = void 0;
    var isFunction_1 = require_isFunction();
    var isScheduler_1 = require_isScheduler();
    function last(arr) {
      return arr[arr.length - 1];
    }
    function popResultSelector(args) {
      return isFunction_1.isFunction(last(args)) ? args.pop() : void 0;
    }
    exports2.popResultSelector = popResultSelector;
    function popScheduler(args) {
      return isScheduler_1.isScheduler(last(args)) ? args.pop() : void 0;
    }
    exports2.popScheduler = popScheduler;
    function popNumber(args, defaultValue) {
      return typeof last(args) === "number" ? args.pop() : defaultValue;
    }
    exports2.popNumber = popNumber;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isArrayLike.js
var require_isArrayLike = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isArrayLike.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isArrayLike = void 0;
    exports2.isArrayLike = (function(x) {
      return x && typeof x.length === "number" && typeof x !== "function";
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isPromise.js
var require_isPromise = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isPromise.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isPromise = void 0;
    var isFunction_1 = require_isFunction();
    function isPromise(value) {
      return isFunction_1.isFunction(value === null || value === void 0 ? void 0 : value.then);
    }
    exports2.isPromise = isPromise;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isInteropObservable.js
var require_isInteropObservable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isInteropObservable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isInteropObservable = void 0;
    var observable_1 = require_observable();
    var isFunction_1 = require_isFunction();
    function isInteropObservable(input) {
      return isFunction_1.isFunction(input[observable_1.observable]);
    }
    exports2.isInteropObservable = isInteropObservable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isAsyncIterable.js
var require_isAsyncIterable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isAsyncIterable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isAsyncIterable = void 0;
    var isFunction_1 = require_isFunction();
    function isAsyncIterable(obj) {
      return Symbol.asyncIterator && isFunction_1.isFunction(obj === null || obj === void 0 ? void 0 : obj[Symbol.asyncIterator]);
    }
    exports2.isAsyncIterable = isAsyncIterable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/throwUnobservableError.js
var require_throwUnobservableError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/throwUnobservableError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createInvalidObservableTypeError = void 0;
    function createInvalidObservableTypeError(input) {
      return new TypeError("You provided " + (input !== null && typeof input === "object" ? "an invalid object" : "'" + input + "'") + " where a stream was expected. You can provide an Observable, Promise, ReadableStream, Array, AsyncIterable, or Iterable.");
    }
    exports2.createInvalidObservableTypeError = createInvalidObservableTypeError;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/symbol/iterator.js
var require_iterator = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/symbol/iterator.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.iterator = exports2.getSymbolIterator = void 0;
    function getSymbolIterator() {
      if (typeof Symbol !== "function" || !Symbol.iterator) {
        return "@@iterator";
      }
      return Symbol.iterator;
    }
    exports2.getSymbolIterator = getSymbolIterator;
    exports2.iterator = getSymbolIterator();
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isIterable.js
var require_isIterable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isIterable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isIterable = void 0;
    var iterator_1 = require_iterator();
    var isFunction_1 = require_isFunction();
    function isIterable(input) {
      return isFunction_1.isFunction(input === null || input === void 0 ? void 0 : input[iterator_1.iterator]);
    }
    exports2.isIterable = isIterable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isReadableStreamLike.js
var require_isReadableStreamLike = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isReadableStreamLike.js"(exports2) {
    "use strict";
    var __generator = exports2 && exports2.__generator || function(thisArg, body) {
      var _ = { label: 0, sent: function() {
        if (t[0] & 1) throw t[1];
        return t[1];
      }, trys: [], ops: [] }, f, y, t, g;
      return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
      }), g;
      function verb(n) {
        return function(v) {
          return step([n, v]);
        };
      }
      function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
          if (y = 0, t) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return { value: op[0] ? op[1] : void 0, done: true };
      }
    };
    var __await = exports2 && exports2.__await || function(v) {
      return this instanceof __await ? (this.v = v, this) : new __await(v);
    };
    var __asyncGenerator = exports2 && exports2.__asyncGenerator || function(thisArg, _arguments, generator) {
      if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
      var g = generator.apply(thisArg, _arguments || []), i, q = [];
      return i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function() {
        return this;
      }, i;
      function verb(n) {
        if (g[n]) i[n] = function(v) {
          return new Promise(function(a, b) {
            q.push([n, v, a, b]) > 1 || resume(n, v);
          });
        };
      }
      function resume(n, v) {
        try {
          step(g[n](v));
        } catch (e) {
          settle(q[0][3], e);
        }
      }
      function step(r) {
        r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r);
      }
      function fulfill(value) {
        resume("next", value);
      }
      function reject(value) {
        resume("throw", value);
      }
      function settle(f, v) {
        if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]);
      }
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isReadableStreamLike = exports2.readableStreamLikeToAsyncGenerator = void 0;
    var isFunction_1 = require_isFunction();
    function readableStreamLikeToAsyncGenerator(readableStream) {
      return __asyncGenerator(this, arguments, function readableStreamLikeToAsyncGenerator_1() {
        var reader, _a, value, done;
        return __generator(this, function(_b) {
          switch (_b.label) {
            case 0:
              reader = readableStream.getReader();
              _b.label = 1;
            case 1:
              _b.trys.push([1, , 9, 10]);
              _b.label = 2;
            case 2:
              if (false) return [3, 8];
              return [4, __await(reader.read())];
            case 3:
              _a = _b.sent(), value = _a.value, done = _a.done;
              if (!done) return [3, 5];
              return [4, __await(void 0)];
            case 4:
              return [2, _b.sent()];
            case 5:
              return [4, __await(value)];
            case 6:
              return [4, _b.sent()];
            case 7:
              _b.sent();
              return [3, 2];
            case 8:
              return [3, 10];
            case 9:
              reader.releaseLock();
              return [7];
            case 10:
              return [2];
          }
        });
      });
    }
    exports2.readableStreamLikeToAsyncGenerator = readableStreamLikeToAsyncGenerator;
    function isReadableStreamLike(obj) {
      return isFunction_1.isFunction(obj === null || obj === void 0 ? void 0 : obj.getReader);
    }
    exports2.isReadableStreamLike = isReadableStreamLike;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/innerFrom.js
var require_innerFrom = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/innerFrom.js"(exports2) {
    "use strict";
    var __awaiter = exports2 && exports2.__awaiter || function(thisArg, _arguments, P, generator) {
      function adopt(value) {
        return value instanceof P ? value : new P(function(resolve) {
          resolve(value);
        });
      }
      return new (P || (P = Promise))(function(resolve, reject) {
        function fulfilled(value) {
          try {
            step(generator.next(value));
          } catch (e) {
            reject(e);
          }
        }
        function rejected(value) {
          try {
            step(generator["throw"](value));
          } catch (e) {
            reject(e);
          }
        }
        function step(result) {
          result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
        }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
      });
    };
    var __generator = exports2 && exports2.__generator || function(thisArg, body) {
      var _ = { label: 0, sent: function() {
        if (t[0] & 1) throw t[1];
        return t[1];
      }, trys: [], ops: [] }, f, y, t, g;
      return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
      }), g;
      function verb(n) {
        return function(v) {
          return step([n, v]);
        };
      }
      function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
          if (y = 0, t) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return { value: op[0] ? op[1] : void 0, done: true };
      }
    };
    var __asyncValues = exports2 && exports2.__asyncValues || function(o) {
      if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
      var m = o[Symbol.asyncIterator], i;
      return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function() {
        return this;
      }, i);
      function verb(n) {
        i[n] = o[n] && function(v) {
          return new Promise(function(resolve, reject) {
            v = o[n](v), settle(resolve, reject, v.done, v.value);
          });
        };
      }
      function settle(resolve, reject, d, v) {
        Promise.resolve(v).then(function(v2) {
          resolve({ value: v2, done: d });
        }, reject);
      }
    };
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.fromReadableStreamLike = exports2.fromAsyncIterable = exports2.fromIterable = exports2.fromPromise = exports2.fromArrayLike = exports2.fromInteropObservable = exports2.innerFrom = void 0;
    var isArrayLike_1 = require_isArrayLike();
    var isPromise_1 = require_isPromise();
    var Observable_1 = require_Observable();
    var isInteropObservable_1 = require_isInteropObservable();
    var isAsyncIterable_1 = require_isAsyncIterable();
    var throwUnobservableError_1 = require_throwUnobservableError();
    var isIterable_1 = require_isIterable();
    var isReadableStreamLike_1 = require_isReadableStreamLike();
    var isFunction_1 = require_isFunction();
    var reportUnhandledError_1 = require_reportUnhandledError();
    var observable_1 = require_observable();
    function innerFrom(input) {
      if (input instanceof Observable_1.Observable) {
        return input;
      }
      if (input != null) {
        if (isInteropObservable_1.isInteropObservable(input)) {
          return fromInteropObservable(input);
        }
        if (isArrayLike_1.isArrayLike(input)) {
          return fromArrayLike(input);
        }
        if (isPromise_1.isPromise(input)) {
          return fromPromise(input);
        }
        if (isAsyncIterable_1.isAsyncIterable(input)) {
          return fromAsyncIterable(input);
        }
        if (isIterable_1.isIterable(input)) {
          return fromIterable(input);
        }
        if (isReadableStreamLike_1.isReadableStreamLike(input)) {
          return fromReadableStreamLike(input);
        }
      }
      throw throwUnobservableError_1.createInvalidObservableTypeError(input);
    }
    exports2.innerFrom = innerFrom;
    function fromInteropObservable(obj) {
      return new Observable_1.Observable(function(subscriber) {
        var obs = obj[observable_1.observable]();
        if (isFunction_1.isFunction(obs.subscribe)) {
          return obs.subscribe(subscriber);
        }
        throw new TypeError("Provided object does not correctly implement Symbol.observable");
      });
    }
    exports2.fromInteropObservable = fromInteropObservable;
    function fromArrayLike(array) {
      return new Observable_1.Observable(function(subscriber) {
        for (var i = 0; i < array.length && !subscriber.closed; i++) {
          subscriber.next(array[i]);
        }
        subscriber.complete();
      });
    }
    exports2.fromArrayLike = fromArrayLike;
    function fromPromise(promise) {
      return new Observable_1.Observable(function(subscriber) {
        promise.then(function(value) {
          if (!subscriber.closed) {
            subscriber.next(value);
            subscriber.complete();
          }
        }, function(err) {
          return subscriber.error(err);
        }).then(null, reportUnhandledError_1.reportUnhandledError);
      });
    }
    exports2.fromPromise = fromPromise;
    function fromIterable(iterable) {
      return new Observable_1.Observable(function(subscriber) {
        var e_1, _a;
        try {
          for (var iterable_1 = __values(iterable), iterable_1_1 = iterable_1.next(); !iterable_1_1.done; iterable_1_1 = iterable_1.next()) {
            var value = iterable_1_1.value;
            subscriber.next(value);
            if (subscriber.closed) {
              return;
            }
          }
        } catch (e_1_1) {
          e_1 = { error: e_1_1 };
        } finally {
          try {
            if (iterable_1_1 && !iterable_1_1.done && (_a = iterable_1.return)) _a.call(iterable_1);
          } finally {
            if (e_1) throw e_1.error;
          }
        }
        subscriber.complete();
      });
    }
    exports2.fromIterable = fromIterable;
    function fromAsyncIterable(asyncIterable) {
      return new Observable_1.Observable(function(subscriber) {
        process(asyncIterable, subscriber).catch(function(err) {
          return subscriber.error(err);
        });
      });
    }
    exports2.fromAsyncIterable = fromAsyncIterable;
    function fromReadableStreamLike(readableStream) {
      return fromAsyncIterable(isReadableStreamLike_1.readableStreamLikeToAsyncGenerator(readableStream));
    }
    exports2.fromReadableStreamLike = fromReadableStreamLike;
    function process(asyncIterable, subscriber) {
      var asyncIterable_1, asyncIterable_1_1;
      var e_2, _a;
      return __awaiter(this, void 0, void 0, function() {
        var value, e_2_1;
        return __generator(this, function(_b) {
          switch (_b.label) {
            case 0:
              _b.trys.push([0, 5, 6, 11]);
              asyncIterable_1 = __asyncValues(asyncIterable);
              _b.label = 1;
            case 1:
              return [4, asyncIterable_1.next()];
            case 2:
              if (!(asyncIterable_1_1 = _b.sent(), !asyncIterable_1_1.done)) return [3, 4];
              value = asyncIterable_1_1.value;
              subscriber.next(value);
              if (subscriber.closed) {
                return [2];
              }
              _b.label = 3;
            case 3:
              return [3, 1];
            case 4:
              return [3, 11];
            case 5:
              e_2_1 = _b.sent();
              e_2 = { error: e_2_1 };
              return [3, 11];
            case 6:
              _b.trys.push([6, , 9, 10]);
              if (!(asyncIterable_1_1 && !asyncIterable_1_1.done && (_a = asyncIterable_1.return))) return [3, 8];
              return [4, _a.call(asyncIterable_1)];
            case 7:
              _b.sent();
              _b.label = 8;
            case 8:
              return [3, 10];
            case 9:
              if (e_2) throw e_2.error;
              return [7];
            case 10:
              return [7];
            case 11:
              subscriber.complete();
              return [2];
          }
        });
      });
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/executeSchedule.js
var require_executeSchedule = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/executeSchedule.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.executeSchedule = void 0;
    function executeSchedule(parentSubscription, scheduler, work, delay, repeat) {
      if (delay === void 0) {
        delay = 0;
      }
      if (repeat === void 0) {
        repeat = false;
      }
      var scheduleSubscription = scheduler.schedule(function() {
        work();
        if (repeat) {
          parentSubscription.add(this.schedule(null, delay));
        } else {
          this.unsubscribe();
        }
      }, delay);
      parentSubscription.add(scheduleSubscription);
      if (!repeat) {
        return scheduleSubscription;
      }
    }
    exports2.executeSchedule = executeSchedule;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/observeOn.js
var require_observeOn = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/observeOn.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.observeOn = void 0;
    var executeSchedule_1 = require_executeSchedule();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function observeOn(scheduler, delay) {
      if (delay === void 0) {
        delay = 0;
      }
      return lift_1.operate(function(source, subscriber) {
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
            return subscriber.next(value);
          }, delay);
        }, function() {
          return executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
            return subscriber.complete();
          }, delay);
        }, function(err) {
          return executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
            return subscriber.error(err);
          }, delay);
        }));
      });
    }
    exports2.observeOn = observeOn;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/subscribeOn.js
var require_subscribeOn = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/subscribeOn.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.subscribeOn = void 0;
    var lift_1 = require_lift();
    function subscribeOn(scheduler, delay) {
      if (delay === void 0) {
        delay = 0;
      }
      return lift_1.operate(function(source, subscriber) {
        subscriber.add(scheduler.schedule(function() {
          return source.subscribe(subscriber);
        }, delay));
      });
    }
    exports2.subscribeOn = subscribeOn;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleObservable.js
var require_scheduleObservable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleObservable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scheduleObservable = void 0;
    var innerFrom_1 = require_innerFrom();
    var observeOn_1 = require_observeOn();
    var subscribeOn_1 = require_subscribeOn();
    function scheduleObservable(input, scheduler) {
      return innerFrom_1.innerFrom(input).pipe(subscribeOn_1.subscribeOn(scheduler), observeOn_1.observeOn(scheduler));
    }
    exports2.scheduleObservable = scheduleObservable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/schedulePromise.js
var require_schedulePromise = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/schedulePromise.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.schedulePromise = void 0;
    var innerFrom_1 = require_innerFrom();
    var observeOn_1 = require_observeOn();
    var subscribeOn_1 = require_subscribeOn();
    function schedulePromise(input, scheduler) {
      return innerFrom_1.innerFrom(input).pipe(subscribeOn_1.subscribeOn(scheduler), observeOn_1.observeOn(scheduler));
    }
    exports2.schedulePromise = schedulePromise;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleArray.js
var require_scheduleArray = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleArray.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scheduleArray = void 0;
    var Observable_1 = require_Observable();
    function scheduleArray(input, scheduler) {
      return new Observable_1.Observable(function(subscriber) {
        var i = 0;
        return scheduler.schedule(function() {
          if (i === input.length) {
            subscriber.complete();
          } else {
            subscriber.next(input[i++]);
            if (!subscriber.closed) {
              this.schedule();
            }
          }
        });
      });
    }
    exports2.scheduleArray = scheduleArray;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleIterable.js
var require_scheduleIterable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleIterable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scheduleIterable = void 0;
    var Observable_1 = require_Observable();
    var iterator_1 = require_iterator();
    var isFunction_1 = require_isFunction();
    var executeSchedule_1 = require_executeSchedule();
    function scheduleIterable(input, scheduler) {
      return new Observable_1.Observable(function(subscriber) {
        var iterator;
        executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
          iterator = input[iterator_1.iterator]();
          executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
            var _a;
            var value;
            var done;
            try {
              _a = iterator.next(), value = _a.value, done = _a.done;
            } catch (err) {
              subscriber.error(err);
              return;
            }
            if (done) {
              subscriber.complete();
            } else {
              subscriber.next(value);
            }
          }, 0, true);
        });
        return function() {
          return isFunction_1.isFunction(iterator === null || iterator === void 0 ? void 0 : iterator.return) && iterator.return();
        };
      });
    }
    exports2.scheduleIterable = scheduleIterable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleAsyncIterable.js
var require_scheduleAsyncIterable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleAsyncIterable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scheduleAsyncIterable = void 0;
    var Observable_1 = require_Observable();
    var executeSchedule_1 = require_executeSchedule();
    function scheduleAsyncIterable(input, scheduler) {
      if (!input) {
        throw new Error("Iterable cannot be null");
      }
      return new Observable_1.Observable(function(subscriber) {
        executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
          var iterator = input[Symbol.asyncIterator]();
          executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
            iterator.next().then(function(result) {
              if (result.done) {
                subscriber.complete();
              } else {
                subscriber.next(result.value);
              }
            });
          }, 0, true);
        });
      });
    }
    exports2.scheduleAsyncIterable = scheduleAsyncIterable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleReadableStreamLike.js
var require_scheduleReadableStreamLike = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduleReadableStreamLike.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scheduleReadableStreamLike = void 0;
    var scheduleAsyncIterable_1 = require_scheduleAsyncIterable();
    var isReadableStreamLike_1 = require_isReadableStreamLike();
    function scheduleReadableStreamLike(input, scheduler) {
      return scheduleAsyncIterable_1.scheduleAsyncIterable(isReadableStreamLike_1.readableStreamLikeToAsyncGenerator(input), scheduler);
    }
    exports2.scheduleReadableStreamLike = scheduleReadableStreamLike;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduled.js
var require_scheduled = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/scheduled/scheduled.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scheduled = void 0;
    var scheduleObservable_1 = require_scheduleObservable();
    var schedulePromise_1 = require_schedulePromise();
    var scheduleArray_1 = require_scheduleArray();
    var scheduleIterable_1 = require_scheduleIterable();
    var scheduleAsyncIterable_1 = require_scheduleAsyncIterable();
    var isInteropObservable_1 = require_isInteropObservable();
    var isPromise_1 = require_isPromise();
    var isArrayLike_1 = require_isArrayLike();
    var isIterable_1 = require_isIterable();
    var isAsyncIterable_1 = require_isAsyncIterable();
    var throwUnobservableError_1 = require_throwUnobservableError();
    var isReadableStreamLike_1 = require_isReadableStreamLike();
    var scheduleReadableStreamLike_1 = require_scheduleReadableStreamLike();
    function scheduled(input, scheduler) {
      if (input != null) {
        if (isInteropObservable_1.isInteropObservable(input)) {
          return scheduleObservable_1.scheduleObservable(input, scheduler);
        }
        if (isArrayLike_1.isArrayLike(input)) {
          return scheduleArray_1.scheduleArray(input, scheduler);
        }
        if (isPromise_1.isPromise(input)) {
          return schedulePromise_1.schedulePromise(input, scheduler);
        }
        if (isAsyncIterable_1.isAsyncIterable(input)) {
          return scheduleAsyncIterable_1.scheduleAsyncIterable(input, scheduler);
        }
        if (isIterable_1.isIterable(input)) {
          return scheduleIterable_1.scheduleIterable(input, scheduler);
        }
        if (isReadableStreamLike_1.isReadableStreamLike(input)) {
          return scheduleReadableStreamLike_1.scheduleReadableStreamLike(input, scheduler);
        }
      }
      throw throwUnobservableError_1.createInvalidObservableTypeError(input);
    }
    exports2.scheduled = scheduled;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/from.js
var require_from = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/from.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.from = void 0;
    var scheduled_1 = require_scheduled();
    var innerFrom_1 = require_innerFrom();
    function from3(input, scheduler) {
      return scheduler ? scheduled_1.scheduled(input, scheduler) : innerFrom_1.innerFrom(input);
    }
    exports2.from = from3;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/of.js
var require_of = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/of.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.of = void 0;
    var args_1 = require_args();
    var from_1 = require_from();
    function of() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var scheduler = args_1.popScheduler(args);
      return from_1.from(args, scheduler);
    }
    exports2.of = of;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/throwError.js
var require_throwError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/throwError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.throwError = void 0;
    var Observable_1 = require_Observable();
    var isFunction_1 = require_isFunction();
    function throwError2(errorOrErrorFactory, scheduler) {
      var errorFactory = isFunction_1.isFunction(errorOrErrorFactory) ? errorOrErrorFactory : function() {
        return errorOrErrorFactory;
      };
      var init = function(subscriber) {
        return subscriber.error(errorFactory());
      };
      return new Observable_1.Observable(scheduler ? function(subscriber) {
        return scheduler.schedule(init, 0, subscriber);
      } : init);
    }
    exports2.throwError = throwError2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Notification.js
var require_Notification = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/Notification.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.observeNotification = exports2.Notification = exports2.NotificationKind = void 0;
    var empty_1 = require_empty();
    var of_1 = require_of();
    var throwError_1 = require_throwError();
    var isFunction_1 = require_isFunction();
    var NotificationKind;
    (function(NotificationKind2) {
      NotificationKind2["NEXT"] = "N";
      NotificationKind2["ERROR"] = "E";
      NotificationKind2["COMPLETE"] = "C";
    })(NotificationKind = exports2.NotificationKind || (exports2.NotificationKind = {}));
    var Notification = (function() {
      function Notification2(kind, value, error) {
        this.kind = kind;
        this.value = value;
        this.error = error;
        this.hasValue = kind === "N";
      }
      Notification2.prototype.observe = function(observer) {
        return observeNotification(this, observer);
      };
      Notification2.prototype.do = function(nextHandler, errorHandler, completeHandler) {
        var _a = this, kind = _a.kind, value = _a.value, error = _a.error;
        return kind === "N" ? nextHandler === null || nextHandler === void 0 ? void 0 : nextHandler(value) : kind === "E" ? errorHandler === null || errorHandler === void 0 ? void 0 : errorHandler(error) : completeHandler === null || completeHandler === void 0 ? void 0 : completeHandler();
      };
      Notification2.prototype.accept = function(nextOrObserver, error, complete) {
        var _a;
        return isFunction_1.isFunction((_a = nextOrObserver) === null || _a === void 0 ? void 0 : _a.next) ? this.observe(nextOrObserver) : this.do(nextOrObserver, error, complete);
      };
      Notification2.prototype.toObservable = function() {
        var _a = this, kind = _a.kind, value = _a.value, error = _a.error;
        var result = kind === "N" ? of_1.of(value) : kind === "E" ? throwError_1.throwError(function() {
          return error;
        }) : kind === "C" ? empty_1.EMPTY : 0;
        if (!result) {
          throw new TypeError("Unexpected notification kind " + kind);
        }
        return result;
      };
      Notification2.createNext = function(value) {
        return new Notification2("N", value);
      };
      Notification2.createError = function(err) {
        return new Notification2("E", void 0, err);
      };
      Notification2.createComplete = function() {
        return Notification2.completeNotification;
      };
      Notification2.completeNotification = new Notification2("C");
      return Notification2;
    })();
    exports2.Notification = Notification;
    function observeNotification(notification, observer) {
      var _a, _b, _c;
      var _d = notification, kind = _d.kind, value = _d.value, error = _d.error;
      if (typeof kind !== "string") {
        throw new TypeError('Invalid notification, missing "kind"');
      }
      kind === "N" ? (_a = observer.next) === null || _a === void 0 ? void 0 : _a.call(observer, value) : kind === "E" ? (_b = observer.error) === null || _b === void 0 ? void 0 : _b.call(observer, error) : (_c = observer.complete) === null || _c === void 0 ? void 0 : _c.call(observer);
    }
    exports2.observeNotification = observeNotification;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isObservable.js
var require_isObservable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isObservable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isObservable = void 0;
    var Observable_1 = require_Observable();
    var isFunction_1 = require_isFunction();
    function isObservable(obj) {
      return !!obj && (obj instanceof Observable_1.Observable || isFunction_1.isFunction(obj.lift) && isFunction_1.isFunction(obj.subscribe));
    }
    exports2.isObservable = isObservable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/EmptyError.js
var require_EmptyError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/EmptyError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.EmptyError = void 0;
    var createErrorClass_1 = require_createErrorClass();
    exports2.EmptyError = createErrorClass_1.createErrorClass(function(_super) {
      return function EmptyErrorImpl() {
        _super(this);
        this.name = "EmptyError";
        this.message = "no elements in sequence";
      };
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/lastValueFrom.js
var require_lastValueFrom = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/lastValueFrom.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.lastValueFrom = void 0;
    var EmptyError_1 = require_EmptyError();
    function lastValueFrom(source, config) {
      var hasConfig = typeof config === "object";
      return new Promise(function(resolve, reject) {
        var _hasValue = false;
        var _value;
        source.subscribe({
          next: function(value) {
            _value = value;
            _hasValue = true;
          },
          error: reject,
          complete: function() {
            if (_hasValue) {
              resolve(_value);
            } else if (hasConfig) {
              resolve(config.defaultValue);
            } else {
              reject(new EmptyError_1.EmptyError());
            }
          }
        });
      });
    }
    exports2.lastValueFrom = lastValueFrom;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/firstValueFrom.js
var require_firstValueFrom = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/firstValueFrom.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.firstValueFrom = void 0;
    var EmptyError_1 = require_EmptyError();
    var Subscriber_1 = require_Subscriber();
    function firstValueFrom5(source, config) {
      var hasConfig = typeof config === "object";
      return new Promise(function(resolve, reject) {
        var subscriber = new Subscriber_1.SafeSubscriber({
          next: function(value) {
            resolve(value);
            subscriber.unsubscribe();
          },
          error: reject,
          complete: function() {
            if (hasConfig) {
              resolve(config.defaultValue);
            } else {
              reject(new EmptyError_1.EmptyError());
            }
          }
        });
        source.subscribe(subscriber);
      });
    }
    exports2.firstValueFrom = firstValueFrom5;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/ArgumentOutOfRangeError.js
var require_ArgumentOutOfRangeError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/ArgumentOutOfRangeError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ArgumentOutOfRangeError = void 0;
    var createErrorClass_1 = require_createErrorClass();
    exports2.ArgumentOutOfRangeError = createErrorClass_1.createErrorClass(function(_super) {
      return function ArgumentOutOfRangeErrorImpl() {
        _super(this);
        this.name = "ArgumentOutOfRangeError";
        this.message = "argument out of range";
      };
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/NotFoundError.js
var require_NotFoundError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/NotFoundError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.NotFoundError = void 0;
    var createErrorClass_1 = require_createErrorClass();
    exports2.NotFoundError = createErrorClass_1.createErrorClass(function(_super) {
      return function NotFoundErrorImpl(message) {
        _super(this);
        this.name = "NotFoundError";
        this.message = message;
      };
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/SequenceError.js
var require_SequenceError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/SequenceError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.SequenceError = void 0;
    var createErrorClass_1 = require_createErrorClass();
    exports2.SequenceError = createErrorClass_1.createErrorClass(function(_super) {
      return function SequenceErrorImpl(message) {
        _super(this);
        this.name = "SequenceError";
        this.message = message;
      };
    });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isDate.js
var require_isDate = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/isDate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isValidDate = void 0;
    function isValidDate(value) {
      return value instanceof Date && !isNaN(value);
    }
    exports2.isValidDate = isValidDate;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timeout.js
var require_timeout = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timeout.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.timeout = exports2.TimeoutError = void 0;
    var async_1 = require_async();
    var isDate_1 = require_isDate();
    var lift_1 = require_lift();
    var innerFrom_1 = require_innerFrom();
    var createErrorClass_1 = require_createErrorClass();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var executeSchedule_1 = require_executeSchedule();
    exports2.TimeoutError = createErrorClass_1.createErrorClass(function(_super) {
      return function TimeoutErrorImpl(info) {
        if (info === void 0) {
          info = null;
        }
        _super(this);
        this.message = "Timeout has occurred";
        this.name = "TimeoutError";
        this.info = info;
      };
    });
    function timeout(config, schedulerArg) {
      var _a = isDate_1.isValidDate(config) ? { first: config } : typeof config === "number" ? { each: config } : config, first = _a.first, each = _a.each, _b = _a.with, _with = _b === void 0 ? timeoutErrorFactory : _b, _c = _a.scheduler, scheduler = _c === void 0 ? schedulerArg !== null && schedulerArg !== void 0 ? schedulerArg : async_1.asyncScheduler : _c, _d = _a.meta, meta = _d === void 0 ? null : _d;
      if (first == null && each == null) {
        throw new TypeError("No timeout provided.");
      }
      return lift_1.operate(function(source, subscriber) {
        var originalSourceSubscription;
        var timerSubscription;
        var lastValue = null;
        var seen = 0;
        var startTimer = function(delay) {
          timerSubscription = executeSchedule_1.executeSchedule(subscriber, scheduler, function() {
            try {
              originalSourceSubscription.unsubscribe();
              innerFrom_1.innerFrom(_with({
                meta,
                lastValue,
                seen
              })).subscribe(subscriber);
            } catch (err) {
              subscriber.error(err);
            }
          }, delay);
        };
        originalSourceSubscription = source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          timerSubscription === null || timerSubscription === void 0 ? void 0 : timerSubscription.unsubscribe();
          seen++;
          subscriber.next(lastValue = value);
          each > 0 && startTimer(each);
        }, void 0, void 0, function() {
          if (!(timerSubscription === null || timerSubscription === void 0 ? void 0 : timerSubscription.closed)) {
            timerSubscription === null || timerSubscription === void 0 ? void 0 : timerSubscription.unsubscribe();
          }
          lastValue = null;
        }));
        !seen && startTimer(first != null ? typeof first === "number" ? first : +first - scheduler.now() : each);
      });
    }
    exports2.timeout = timeout;
    function timeoutErrorFactory(info) {
      throw new exports2.TimeoutError(info);
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/map.js
var require_map = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/map.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.map = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function map2(project, thisArg) {
      return lift_1.operate(function(source, subscriber) {
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          subscriber.next(project.call(thisArg, value, index++));
        }));
      });
    }
    exports2.map = map2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/mapOneOrManyArgs.js
var require_mapOneOrManyArgs = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/mapOneOrManyArgs.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mapOneOrManyArgs = void 0;
    var map_1 = require_map();
    var isArray = Array.isArray;
    function callOrApply(fn, args) {
      return isArray(args) ? fn.apply(void 0, __spreadArray([], __read(args))) : fn(args);
    }
    function mapOneOrManyArgs(fn) {
      return map_1.map(function(args) {
        return callOrApply(fn, args);
      });
    }
    exports2.mapOneOrManyArgs = mapOneOrManyArgs;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/bindCallbackInternals.js
var require_bindCallbackInternals = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/bindCallbackInternals.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bindCallbackInternals = void 0;
    var isScheduler_1 = require_isScheduler();
    var Observable_1 = require_Observable();
    var subscribeOn_1 = require_subscribeOn();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    var observeOn_1 = require_observeOn();
    var AsyncSubject_1 = require_AsyncSubject();
    function bindCallbackInternals(isNodeStyle, callbackFunc, resultSelector, scheduler) {
      if (resultSelector) {
        if (isScheduler_1.isScheduler(resultSelector)) {
          scheduler = resultSelector;
        } else {
          return function() {
            var args = [];
            for (var _i = 0; _i < arguments.length; _i++) {
              args[_i] = arguments[_i];
            }
            return bindCallbackInternals(isNodeStyle, callbackFunc, scheduler).apply(this, args).pipe(mapOneOrManyArgs_1.mapOneOrManyArgs(resultSelector));
          };
        }
      }
      if (scheduler) {
        return function() {
          var args = [];
          for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
          }
          return bindCallbackInternals(isNodeStyle, callbackFunc).apply(this, args).pipe(subscribeOn_1.subscribeOn(scheduler), observeOn_1.observeOn(scheduler));
        };
      }
      return function() {
        var _this = this;
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
          args[_i] = arguments[_i];
        }
        var subject = new AsyncSubject_1.AsyncSubject();
        var uninitialized = true;
        return new Observable_1.Observable(function(subscriber) {
          var subs = subject.subscribe(subscriber);
          if (uninitialized) {
            uninitialized = false;
            var isAsync_1 = false;
            var isComplete_1 = false;
            callbackFunc.apply(_this, __spreadArray(__spreadArray([], __read(args)), [
              function() {
                var results = [];
                for (var _i2 = 0; _i2 < arguments.length; _i2++) {
                  results[_i2] = arguments[_i2];
                }
                if (isNodeStyle) {
                  var err = results.shift();
                  if (err != null) {
                    subject.error(err);
                    return;
                  }
                }
                subject.next(1 < results.length ? results : results[0]);
                isComplete_1 = true;
                if (isAsync_1) {
                  subject.complete();
                }
              }
            ]));
            if (isComplete_1) {
              subject.complete();
            }
            isAsync_1 = true;
          }
          return subs;
        });
      };
    }
    exports2.bindCallbackInternals = bindCallbackInternals;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/bindCallback.js
var require_bindCallback = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/bindCallback.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bindCallback = void 0;
    var bindCallbackInternals_1 = require_bindCallbackInternals();
    function bindCallback(callbackFunc, resultSelector, scheduler) {
      return bindCallbackInternals_1.bindCallbackInternals(false, callbackFunc, resultSelector, scheduler);
    }
    exports2.bindCallback = bindCallback;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/bindNodeCallback.js
var require_bindNodeCallback = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/bindNodeCallback.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bindNodeCallback = void 0;
    var bindCallbackInternals_1 = require_bindCallbackInternals();
    function bindNodeCallback(callbackFunc, resultSelector, scheduler) {
      return bindCallbackInternals_1.bindCallbackInternals(true, callbackFunc, resultSelector, scheduler);
    }
    exports2.bindNodeCallback = bindNodeCallback;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/argsArgArrayOrObject.js
var require_argsArgArrayOrObject = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/argsArgArrayOrObject.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.argsArgArrayOrObject = void 0;
    var isArray = Array.isArray;
    var getPrototypeOf = Object.getPrototypeOf;
    var objectProto = Object.prototype;
    var getKeys = Object.keys;
    function argsArgArrayOrObject(args) {
      if (args.length === 1) {
        var first_1 = args[0];
        if (isArray(first_1)) {
          return { args: first_1, keys: null };
        }
        if (isPOJO(first_1)) {
          var keys = getKeys(first_1);
          return {
            args: keys.map(function(key) {
              return first_1[key];
            }),
            keys
          };
        }
      }
      return { args, keys: null };
    }
    exports2.argsArgArrayOrObject = argsArgArrayOrObject;
    function isPOJO(obj) {
      return obj && typeof obj === "object" && getPrototypeOf(obj) === objectProto;
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/createObject.js
var require_createObject = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/createObject.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createObject = void 0;
    function createObject(keys, values) {
      return keys.reduce(function(result, key, i) {
        return result[key] = values[i], result;
      }, {});
    }
    exports2.createObject = createObject;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/combineLatest.js
var require_combineLatest = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/combineLatest.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.combineLatestInit = exports2.combineLatest = void 0;
    var Observable_1 = require_Observable();
    var argsArgArrayOrObject_1 = require_argsArgArrayOrObject();
    var from_1 = require_from();
    var identity_1 = require_identity();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    var args_1 = require_args();
    var createObject_1 = require_createObject();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var executeSchedule_1 = require_executeSchedule();
    function combineLatest() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var scheduler = args_1.popScheduler(args);
      var resultSelector = args_1.popResultSelector(args);
      var _a = argsArgArrayOrObject_1.argsArgArrayOrObject(args), observables = _a.args, keys = _a.keys;
      if (observables.length === 0) {
        return from_1.from([], scheduler);
      }
      var result = new Observable_1.Observable(combineLatestInit(observables, scheduler, keys ? function(values) {
        return createObject_1.createObject(keys, values);
      } : identity_1.identity));
      return resultSelector ? result.pipe(mapOneOrManyArgs_1.mapOneOrManyArgs(resultSelector)) : result;
    }
    exports2.combineLatest = combineLatest;
    function combineLatestInit(observables, scheduler, valueTransform) {
      if (valueTransform === void 0) {
        valueTransform = identity_1.identity;
      }
      return function(subscriber) {
        maybeSchedule(scheduler, function() {
          var length = observables.length;
          var values = new Array(length);
          var active = length;
          var remainingFirstValues = length;
          var _loop_1 = function(i2) {
            maybeSchedule(scheduler, function() {
              var source = from_1.from(observables[i2], scheduler);
              var hasFirstValue = false;
              source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
                values[i2] = value;
                if (!hasFirstValue) {
                  hasFirstValue = true;
                  remainingFirstValues--;
                }
                if (!remainingFirstValues) {
                  subscriber.next(valueTransform(values.slice()));
                }
              }, function() {
                if (!--active) {
                  subscriber.complete();
                }
              }));
            }, subscriber);
          };
          for (var i = 0; i < length; i++) {
            _loop_1(i);
          }
        }, subscriber);
      };
    }
    exports2.combineLatestInit = combineLatestInit;
    function maybeSchedule(scheduler, execute, subscription) {
      if (scheduler) {
        executeSchedule_1.executeSchedule(subscription, scheduler, execute);
      } else {
        execute();
      }
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeInternals.js
var require_mergeInternals = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeInternals.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeInternals = void 0;
    var innerFrom_1 = require_innerFrom();
    var executeSchedule_1 = require_executeSchedule();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function mergeInternals(source, subscriber, project, concurrent, onBeforeNext, expand, innerSubScheduler, additionalFinalizer) {
      var buffer = [];
      var active = 0;
      var index = 0;
      var isComplete = false;
      var checkComplete = function() {
        if (isComplete && !buffer.length && !active) {
          subscriber.complete();
        }
      };
      var outerNext = function(value) {
        return active < concurrent ? doInnerSub(value) : buffer.push(value);
      };
      var doInnerSub = function(value) {
        expand && subscriber.next(value);
        active++;
        var innerComplete = false;
        innerFrom_1.innerFrom(project(value, index++)).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(innerValue) {
          onBeforeNext === null || onBeforeNext === void 0 ? void 0 : onBeforeNext(innerValue);
          if (expand) {
            outerNext(innerValue);
          } else {
            subscriber.next(innerValue);
          }
        }, function() {
          innerComplete = true;
        }, void 0, function() {
          if (innerComplete) {
            try {
              active--;
              var _loop_1 = function() {
                var bufferedValue = buffer.shift();
                if (innerSubScheduler) {
                  executeSchedule_1.executeSchedule(subscriber, innerSubScheduler, function() {
                    return doInnerSub(bufferedValue);
                  });
                } else {
                  doInnerSub(bufferedValue);
                }
              };
              while (buffer.length && active < concurrent) {
                _loop_1();
              }
              checkComplete();
            } catch (err) {
              subscriber.error(err);
            }
          }
        }));
      };
      source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, outerNext, function() {
        isComplete = true;
        checkComplete();
      }));
      return function() {
        additionalFinalizer === null || additionalFinalizer === void 0 ? void 0 : additionalFinalizer();
      };
    }
    exports2.mergeInternals = mergeInternals;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeMap.js
var require_mergeMap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeMap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeMap = void 0;
    var map_1 = require_map();
    var innerFrom_1 = require_innerFrom();
    var lift_1 = require_lift();
    var mergeInternals_1 = require_mergeInternals();
    var isFunction_1 = require_isFunction();
    function mergeMap2(project, resultSelector, concurrent) {
      if (concurrent === void 0) {
        concurrent = Infinity;
      }
      if (isFunction_1.isFunction(resultSelector)) {
        return mergeMap2(function(a, i) {
          return map_1.map(function(b, ii) {
            return resultSelector(a, b, i, ii);
          })(innerFrom_1.innerFrom(project(a, i)));
        }, concurrent);
      } else if (typeof resultSelector === "number") {
        concurrent = resultSelector;
      }
      return lift_1.operate(function(source, subscriber) {
        return mergeInternals_1.mergeInternals(source, subscriber, project, concurrent);
      });
    }
    exports2.mergeMap = mergeMap2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeAll.js
var require_mergeAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeAll = void 0;
    var mergeMap_1 = require_mergeMap();
    var identity_1 = require_identity();
    function mergeAll(concurrent) {
      if (concurrent === void 0) {
        concurrent = Infinity;
      }
      return mergeMap_1.mergeMap(identity_1.identity, concurrent);
    }
    exports2.mergeAll = mergeAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatAll.js
var require_concatAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.concatAll = void 0;
    var mergeAll_1 = require_mergeAll();
    function concatAll() {
      return mergeAll_1.mergeAll(1);
    }
    exports2.concatAll = concatAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/concat.js
var require_concat = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/concat.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.concat = void 0;
    var concatAll_1 = require_concatAll();
    var args_1 = require_args();
    var from_1 = require_from();
    function concat() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      return concatAll_1.concatAll()(from_1.from(args, args_1.popScheduler(args)));
    }
    exports2.concat = concat;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/defer.js
var require_defer = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/defer.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.defer = void 0;
    var Observable_1 = require_Observable();
    var innerFrom_1 = require_innerFrom();
    function defer(observableFactory) {
      return new Observable_1.Observable(function(subscriber) {
        innerFrom_1.innerFrom(observableFactory()).subscribe(subscriber);
      });
    }
    exports2.defer = defer;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/connectable.js
var require_connectable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/connectable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.connectable = void 0;
    var Subject_1 = require_Subject();
    var Observable_1 = require_Observable();
    var defer_1 = require_defer();
    var DEFAULT_CONFIG = {
      connector: function() {
        return new Subject_1.Subject();
      },
      resetOnDisconnect: true
    };
    function connectable(source, config) {
      if (config === void 0) {
        config = DEFAULT_CONFIG;
      }
      var connection = null;
      var connector = config.connector, _a = config.resetOnDisconnect, resetOnDisconnect = _a === void 0 ? true : _a;
      var subject = connector();
      var result = new Observable_1.Observable(function(subscriber) {
        return subject.subscribe(subscriber);
      });
      result.connect = function() {
        if (!connection || connection.closed) {
          connection = defer_1.defer(function() {
            return source;
          }).subscribe(subject);
          if (resetOnDisconnect) {
            connection.add(function() {
              return subject = connector();
            });
          }
        }
        return connection;
      };
      return result;
    }
    exports2.connectable = connectable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/forkJoin.js
var require_forkJoin = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/forkJoin.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.forkJoin = void 0;
    var Observable_1 = require_Observable();
    var argsArgArrayOrObject_1 = require_argsArgArrayOrObject();
    var innerFrom_1 = require_innerFrom();
    var args_1 = require_args();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    var createObject_1 = require_createObject();
    function forkJoin() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var resultSelector = args_1.popResultSelector(args);
      var _a = argsArgArrayOrObject_1.argsArgArrayOrObject(args), sources = _a.args, keys = _a.keys;
      var result = new Observable_1.Observable(function(subscriber) {
        var length = sources.length;
        if (!length) {
          subscriber.complete();
          return;
        }
        var values = new Array(length);
        var remainingCompletions = length;
        var remainingEmissions = length;
        var _loop_1 = function(sourceIndex2) {
          var hasValue = false;
          innerFrom_1.innerFrom(sources[sourceIndex2]).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
            if (!hasValue) {
              hasValue = true;
              remainingEmissions--;
            }
            values[sourceIndex2] = value;
          }, function() {
            return remainingCompletions--;
          }, void 0, function() {
            if (!remainingCompletions || !hasValue) {
              if (!remainingEmissions) {
                subscriber.next(keys ? createObject_1.createObject(keys, values) : values);
              }
              subscriber.complete();
            }
          }));
        };
        for (var sourceIndex = 0; sourceIndex < length; sourceIndex++) {
          _loop_1(sourceIndex);
        }
      });
      return resultSelector ? result.pipe(mapOneOrManyArgs_1.mapOneOrManyArgs(resultSelector)) : result;
    }
    exports2.forkJoin = forkJoin;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/fromEvent.js
var require_fromEvent = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/fromEvent.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.fromEvent = void 0;
    var innerFrom_1 = require_innerFrom();
    var Observable_1 = require_Observable();
    var mergeMap_1 = require_mergeMap();
    var isArrayLike_1 = require_isArrayLike();
    var isFunction_1 = require_isFunction();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    var nodeEventEmitterMethods = ["addListener", "removeListener"];
    var eventTargetMethods = ["addEventListener", "removeEventListener"];
    var jqueryMethods = ["on", "off"];
    function fromEvent(target, eventName, options, resultSelector) {
      if (isFunction_1.isFunction(options)) {
        resultSelector = options;
        options = void 0;
      }
      if (resultSelector) {
        return fromEvent(target, eventName, options).pipe(mapOneOrManyArgs_1.mapOneOrManyArgs(resultSelector));
      }
      var _a = __read(isEventTarget(target) ? eventTargetMethods.map(function(methodName) {
        return function(handler) {
          return target[methodName](eventName, handler, options);
        };
      }) : isNodeStyleEventEmitter(target) ? nodeEventEmitterMethods.map(toCommonHandlerRegistry(target, eventName)) : isJQueryStyleEventEmitter(target) ? jqueryMethods.map(toCommonHandlerRegistry(target, eventName)) : [], 2), add = _a[0], remove = _a[1];
      if (!add) {
        if (isArrayLike_1.isArrayLike(target)) {
          return mergeMap_1.mergeMap(function(subTarget) {
            return fromEvent(subTarget, eventName, options);
          })(innerFrom_1.innerFrom(target));
        }
      }
      if (!add) {
        throw new TypeError("Invalid event target");
      }
      return new Observable_1.Observable(function(subscriber) {
        var handler = function() {
          var args = [];
          for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
          }
          return subscriber.next(1 < args.length ? args : args[0]);
        };
        add(handler);
        return function() {
          return remove(handler);
        };
      });
    }
    exports2.fromEvent = fromEvent;
    function toCommonHandlerRegistry(target, eventName) {
      return function(methodName) {
        return function(handler) {
          return target[methodName](eventName, handler);
        };
      };
    }
    function isNodeStyleEventEmitter(target) {
      return isFunction_1.isFunction(target.addListener) && isFunction_1.isFunction(target.removeListener);
    }
    function isJQueryStyleEventEmitter(target) {
      return isFunction_1.isFunction(target.on) && isFunction_1.isFunction(target.off);
    }
    function isEventTarget(target) {
      return isFunction_1.isFunction(target.addEventListener) && isFunction_1.isFunction(target.removeEventListener);
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/fromEventPattern.js
var require_fromEventPattern = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/fromEventPattern.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.fromEventPattern = void 0;
    var Observable_1 = require_Observable();
    var isFunction_1 = require_isFunction();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    function fromEventPattern(addHandler, removeHandler, resultSelector) {
      if (resultSelector) {
        return fromEventPattern(addHandler, removeHandler).pipe(mapOneOrManyArgs_1.mapOneOrManyArgs(resultSelector));
      }
      return new Observable_1.Observable(function(subscriber) {
        var handler = function() {
          var e = [];
          for (var _i = 0; _i < arguments.length; _i++) {
            e[_i] = arguments[_i];
          }
          return subscriber.next(e.length === 1 ? e[0] : e);
        };
        var retValue = addHandler(handler);
        return isFunction_1.isFunction(removeHandler) ? function() {
          return removeHandler(handler, retValue);
        } : void 0;
      });
    }
    exports2.fromEventPattern = fromEventPattern;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/generate.js
var require_generate = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/generate.js"(exports2) {
    "use strict";
    var __generator = exports2 && exports2.__generator || function(thisArg, body) {
      var _ = { label: 0, sent: function() {
        if (t[0] & 1) throw t[1];
        return t[1];
      }, trys: [], ops: [] }, f, y, t, g;
      return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
      }), g;
      function verb(n) {
        return function(v) {
          return step([n, v]);
        };
      }
      function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
          if (y = 0, t) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return { value: op[0] ? op[1] : void 0, done: true };
      }
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.generate = void 0;
    var identity_1 = require_identity();
    var isScheduler_1 = require_isScheduler();
    var defer_1 = require_defer();
    var scheduleIterable_1 = require_scheduleIterable();
    function generate(initialStateOrOptions, condition, iterate, resultSelectorOrScheduler, scheduler) {
      var _a, _b;
      var resultSelector;
      var initialState;
      if (arguments.length === 1) {
        _a = initialStateOrOptions, initialState = _a.initialState, condition = _a.condition, iterate = _a.iterate, _b = _a.resultSelector, resultSelector = _b === void 0 ? identity_1.identity : _b, scheduler = _a.scheduler;
      } else {
        initialState = initialStateOrOptions;
        if (!resultSelectorOrScheduler || isScheduler_1.isScheduler(resultSelectorOrScheduler)) {
          resultSelector = identity_1.identity;
          scheduler = resultSelectorOrScheduler;
        } else {
          resultSelector = resultSelectorOrScheduler;
        }
      }
      function gen() {
        var state;
        return __generator(this, function(_a2) {
          switch (_a2.label) {
            case 0:
              state = initialState;
              _a2.label = 1;
            case 1:
              if (!(!condition || condition(state))) return [3, 4];
              return [4, resultSelector(state)];
            case 2:
              _a2.sent();
              _a2.label = 3;
            case 3:
              state = iterate(state);
              return [3, 1];
            case 4:
              return [2];
          }
        });
      }
      return defer_1.defer(scheduler ? function() {
        return scheduleIterable_1.scheduleIterable(gen(), scheduler);
      } : gen);
    }
    exports2.generate = generate;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/iif.js
var require_iif = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/iif.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.iif = void 0;
    var defer_1 = require_defer();
    function iif(condition, trueResult, falseResult) {
      return defer_1.defer(function() {
        return condition() ? trueResult : falseResult;
      });
    }
    exports2.iif = iif;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/timer.js
var require_timer = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/timer.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.timer = void 0;
    var Observable_1 = require_Observable();
    var async_1 = require_async();
    var isScheduler_1 = require_isScheduler();
    var isDate_1 = require_isDate();
    function timer2(dueTime, intervalOrScheduler, scheduler) {
      if (dueTime === void 0) {
        dueTime = 0;
      }
      if (scheduler === void 0) {
        scheduler = async_1.async;
      }
      var intervalDuration = -1;
      if (intervalOrScheduler != null) {
        if (isScheduler_1.isScheduler(intervalOrScheduler)) {
          scheduler = intervalOrScheduler;
        } else {
          intervalDuration = intervalOrScheduler;
        }
      }
      return new Observable_1.Observable(function(subscriber) {
        var due = isDate_1.isValidDate(dueTime) ? +dueTime - scheduler.now() : dueTime;
        if (due < 0) {
          due = 0;
        }
        var n = 0;
        return scheduler.schedule(function() {
          if (!subscriber.closed) {
            subscriber.next(n++);
            if (0 <= intervalDuration) {
              this.schedule(void 0, intervalDuration);
            } else {
              subscriber.complete();
            }
          }
        }, due);
      });
    }
    exports2.timer = timer2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/interval.js
var require_interval = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/interval.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.interval = void 0;
    var async_1 = require_async();
    var timer_1 = require_timer();
    function interval(period, scheduler) {
      if (period === void 0) {
        period = 0;
      }
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      if (period < 0) {
        period = 0;
      }
      return timer_1.timer(period, period, scheduler);
    }
    exports2.interval = interval;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/merge.js
var require_merge = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/merge.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.merge = void 0;
    var mergeAll_1 = require_mergeAll();
    var innerFrom_1 = require_innerFrom();
    var empty_1 = require_empty();
    var args_1 = require_args();
    var from_1 = require_from();
    function merge() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var scheduler = args_1.popScheduler(args);
      var concurrent = args_1.popNumber(args, Infinity);
      var sources = args;
      return !sources.length ? empty_1.EMPTY : sources.length === 1 ? innerFrom_1.innerFrom(sources[0]) : mergeAll_1.mergeAll(concurrent)(from_1.from(sources, scheduler));
    }
    exports2.merge = merge;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/never.js
var require_never = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/never.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.never = exports2.NEVER = void 0;
    var Observable_1 = require_Observable();
    var noop_1 = require_noop();
    exports2.NEVER = new Observable_1.Observable(noop_1.noop);
    function never() {
      return exports2.NEVER;
    }
    exports2.never = never;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/argsOrArgArray.js
var require_argsOrArgArray = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/argsOrArgArray.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.argsOrArgArray = void 0;
    var isArray = Array.isArray;
    function argsOrArgArray(args) {
      return args.length === 1 && isArray(args[0]) ? args[0] : args;
    }
    exports2.argsOrArgArray = argsOrArgArray;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/onErrorResumeNext.js
var require_onErrorResumeNext = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/onErrorResumeNext.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.onErrorResumeNext = void 0;
    var Observable_1 = require_Observable();
    var argsOrArgArray_1 = require_argsOrArgArray();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var noop_1 = require_noop();
    var innerFrom_1 = require_innerFrom();
    function onErrorResumeNext() {
      var sources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
      }
      var nextSources = argsOrArgArray_1.argsOrArgArray(sources);
      return new Observable_1.Observable(function(subscriber) {
        var sourceIndex = 0;
        var subscribeNext = function() {
          if (sourceIndex < nextSources.length) {
            var nextSource = void 0;
            try {
              nextSource = innerFrom_1.innerFrom(nextSources[sourceIndex++]);
            } catch (err) {
              subscribeNext();
              return;
            }
            var innerSubscriber = new OperatorSubscriber_1.OperatorSubscriber(subscriber, void 0, noop_1.noop, noop_1.noop);
            nextSource.subscribe(innerSubscriber);
            innerSubscriber.add(subscribeNext);
          } else {
            subscriber.complete();
          }
        };
        subscribeNext();
      });
    }
    exports2.onErrorResumeNext = onErrorResumeNext;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/pairs.js
var require_pairs = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/pairs.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.pairs = void 0;
    var from_1 = require_from();
    function pairs(obj, scheduler) {
      return from_1.from(Object.entries(obj), scheduler);
    }
    exports2.pairs = pairs;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/not.js
var require_not = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/util/not.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.not = void 0;
    function not(pred, thisArg) {
      return function(value, index) {
        return !pred.call(thisArg, value, index);
      };
    }
    exports2.not = not;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/filter.js
var require_filter = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/filter.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.filter = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function filter(predicate, thisArg) {
      return lift_1.operate(function(source, subscriber) {
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return predicate.call(thisArg, value, index++) && subscriber.next(value);
        }));
      });
    }
    exports2.filter = filter;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/partition.js
var require_partition = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/partition.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.partition = void 0;
    var not_1 = require_not();
    var filter_1 = require_filter();
    var innerFrom_1 = require_innerFrom();
    function partition(source, predicate, thisArg) {
      return [filter_1.filter(predicate, thisArg)(innerFrom_1.innerFrom(source)), filter_1.filter(not_1.not(predicate, thisArg))(innerFrom_1.innerFrom(source))];
    }
    exports2.partition = partition;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/race.js
var require_race = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/race.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.raceInit = exports2.race = void 0;
    var Observable_1 = require_Observable();
    var innerFrom_1 = require_innerFrom();
    var argsOrArgArray_1 = require_argsOrArgArray();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function race() {
      var sources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
      }
      sources = argsOrArgArray_1.argsOrArgArray(sources);
      return sources.length === 1 ? innerFrom_1.innerFrom(sources[0]) : new Observable_1.Observable(raceInit(sources));
    }
    exports2.race = race;
    function raceInit(sources) {
      return function(subscriber) {
        var subscriptions = [];
        var _loop_1 = function(i2) {
          subscriptions.push(innerFrom_1.innerFrom(sources[i2]).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
            if (subscriptions) {
              for (var s = 0; s < subscriptions.length; s++) {
                s !== i2 && subscriptions[s].unsubscribe();
              }
              subscriptions = null;
            }
            subscriber.next(value);
          })));
        };
        for (var i = 0; subscriptions && !subscriber.closed && i < sources.length; i++) {
          _loop_1(i);
        }
      };
    }
    exports2.raceInit = raceInit;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/range.js
var require_range = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/range.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.range = void 0;
    var Observable_1 = require_Observable();
    var empty_1 = require_empty();
    function range(start, count, scheduler) {
      if (count == null) {
        count = start;
        start = 0;
      }
      if (count <= 0) {
        return empty_1.EMPTY;
      }
      var end = count + start;
      return new Observable_1.Observable(scheduler ? function(subscriber) {
        var n = start;
        return scheduler.schedule(function() {
          if (n < end) {
            subscriber.next(n++);
            this.schedule();
          } else {
            subscriber.complete();
          }
        });
      } : function(subscriber) {
        var n = start;
        while (n < end && !subscriber.closed) {
          subscriber.next(n++);
        }
        subscriber.complete();
      });
    }
    exports2.range = range;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/using.js
var require_using = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/using.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.using = void 0;
    var Observable_1 = require_Observable();
    var innerFrom_1 = require_innerFrom();
    var empty_1 = require_empty();
    function using(resourceFactory, observableFactory) {
      return new Observable_1.Observable(function(subscriber) {
        var resource = resourceFactory();
        var result = observableFactory(resource);
        var source = result ? innerFrom_1.innerFrom(result) : empty_1.EMPTY;
        source.subscribe(subscriber);
        return function() {
          if (resource) {
            resource.unsubscribe();
          }
        };
      });
    }
    exports2.using = using;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/zip.js
var require_zip = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/zip.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.zip = void 0;
    var Observable_1 = require_Observable();
    var innerFrom_1 = require_innerFrom();
    var argsOrArgArray_1 = require_argsOrArgArray();
    var empty_1 = require_empty();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var args_1 = require_args();
    function zip() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var resultSelector = args_1.popResultSelector(args);
      var sources = argsOrArgArray_1.argsOrArgArray(args);
      return sources.length ? new Observable_1.Observable(function(subscriber) {
        var buffers = sources.map(function() {
          return [];
        });
        var completed = sources.map(function() {
          return false;
        });
        subscriber.add(function() {
          buffers = completed = null;
        });
        var _loop_1 = function(sourceIndex2) {
          innerFrom_1.innerFrom(sources[sourceIndex2]).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
            buffers[sourceIndex2].push(value);
            if (buffers.every(function(buffer) {
              return buffer.length;
            })) {
              var result = buffers.map(function(buffer) {
                return buffer.shift();
              });
              subscriber.next(resultSelector ? resultSelector.apply(void 0, __spreadArray([], __read(result))) : result);
              if (buffers.some(function(buffer, i) {
                return !buffer.length && completed[i];
              })) {
                subscriber.complete();
              }
            }
          }, function() {
            completed[sourceIndex2] = true;
            !buffers[sourceIndex2].length && subscriber.complete();
          }));
        };
        for (var sourceIndex = 0; !subscriber.closed && sourceIndex < sources.length; sourceIndex++) {
          _loop_1(sourceIndex);
        }
        return function() {
          buffers = completed = null;
        };
      }) : empty_1.EMPTY;
    }
    exports2.zip = zip;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/types.js
var require_types = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/audit.js
var require_audit = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/audit.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.audit = void 0;
    var lift_1 = require_lift();
    var innerFrom_1 = require_innerFrom();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function audit(durationSelector) {
      return lift_1.operate(function(source, subscriber) {
        var hasValue = false;
        var lastValue = null;
        var durationSubscriber = null;
        var isComplete = false;
        var endDuration = function() {
          durationSubscriber === null || durationSubscriber === void 0 ? void 0 : durationSubscriber.unsubscribe();
          durationSubscriber = null;
          if (hasValue) {
            hasValue = false;
            var value = lastValue;
            lastValue = null;
            subscriber.next(value);
          }
          isComplete && subscriber.complete();
        };
        var cleanupDuration = function() {
          durationSubscriber = null;
          isComplete && subscriber.complete();
        };
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          hasValue = true;
          lastValue = value;
          if (!durationSubscriber) {
            innerFrom_1.innerFrom(durationSelector(value)).subscribe(durationSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, endDuration, cleanupDuration));
          }
        }, function() {
          isComplete = true;
          (!hasValue || !durationSubscriber || durationSubscriber.closed) && subscriber.complete();
        }));
      });
    }
    exports2.audit = audit;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/auditTime.js
var require_auditTime = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/auditTime.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.auditTime = void 0;
    var async_1 = require_async();
    var audit_1 = require_audit();
    var timer_1 = require_timer();
    function auditTime(duration, scheduler) {
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      return audit_1.audit(function() {
        return timer_1.timer(duration, scheduler);
      });
    }
    exports2.auditTime = auditTime;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/buffer.js
var require_buffer = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/buffer.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.buffer = void 0;
    var lift_1 = require_lift();
    var noop_1 = require_noop();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    function buffer(closingNotifier) {
      return lift_1.operate(function(source, subscriber) {
        var currentBuffer = [];
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return currentBuffer.push(value);
        }, function() {
          subscriber.next(currentBuffer);
          subscriber.complete();
        }));
        innerFrom_1.innerFrom(closingNotifier).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          var b = currentBuffer;
          currentBuffer = [];
          subscriber.next(b);
        }, noop_1.noop));
        return function() {
          currentBuffer = null;
        };
      });
    }
    exports2.buffer = buffer;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferCount.js
var require_bufferCount = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferCount.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bufferCount = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var arrRemove_1 = require_arrRemove();
    function bufferCount(bufferSize, startBufferEvery) {
      if (startBufferEvery === void 0) {
        startBufferEvery = null;
      }
      startBufferEvery = startBufferEvery !== null && startBufferEvery !== void 0 ? startBufferEvery : bufferSize;
      return lift_1.operate(function(source, subscriber) {
        var buffers = [];
        var count = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var e_1, _a, e_2, _b;
          var toEmit = null;
          if (count++ % startBufferEvery === 0) {
            buffers.push([]);
          }
          try {
            for (var buffers_1 = __values(buffers), buffers_1_1 = buffers_1.next(); !buffers_1_1.done; buffers_1_1 = buffers_1.next()) {
              var buffer = buffers_1_1.value;
              buffer.push(value);
              if (bufferSize <= buffer.length) {
                toEmit = toEmit !== null && toEmit !== void 0 ? toEmit : [];
                toEmit.push(buffer);
              }
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (buffers_1_1 && !buffers_1_1.done && (_a = buffers_1.return)) _a.call(buffers_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
          if (toEmit) {
            try {
              for (var toEmit_1 = __values(toEmit), toEmit_1_1 = toEmit_1.next(); !toEmit_1_1.done; toEmit_1_1 = toEmit_1.next()) {
                var buffer = toEmit_1_1.value;
                arrRemove_1.arrRemove(buffers, buffer);
                subscriber.next(buffer);
              }
            } catch (e_2_1) {
              e_2 = { error: e_2_1 };
            } finally {
              try {
                if (toEmit_1_1 && !toEmit_1_1.done && (_b = toEmit_1.return)) _b.call(toEmit_1);
              } finally {
                if (e_2) throw e_2.error;
              }
            }
          }
        }, function() {
          var e_3, _a;
          try {
            for (var buffers_2 = __values(buffers), buffers_2_1 = buffers_2.next(); !buffers_2_1.done; buffers_2_1 = buffers_2.next()) {
              var buffer = buffers_2_1.value;
              subscriber.next(buffer);
            }
          } catch (e_3_1) {
            e_3 = { error: e_3_1 };
          } finally {
            try {
              if (buffers_2_1 && !buffers_2_1.done && (_a = buffers_2.return)) _a.call(buffers_2);
            } finally {
              if (e_3) throw e_3.error;
            }
          }
          subscriber.complete();
        }, void 0, function() {
          buffers = null;
        }));
      });
    }
    exports2.bufferCount = bufferCount;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferTime.js
var require_bufferTime = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferTime.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bufferTime = void 0;
    var Subscription_1 = require_Subscription();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var arrRemove_1 = require_arrRemove();
    var async_1 = require_async();
    var args_1 = require_args();
    var executeSchedule_1 = require_executeSchedule();
    function bufferTime(bufferTimeSpan) {
      var _a, _b;
      var otherArgs = [];
      for (var _i = 1; _i < arguments.length; _i++) {
        otherArgs[_i - 1] = arguments[_i];
      }
      var scheduler = (_a = args_1.popScheduler(otherArgs)) !== null && _a !== void 0 ? _a : async_1.asyncScheduler;
      var bufferCreationInterval = (_b = otherArgs[0]) !== null && _b !== void 0 ? _b : null;
      var maxBufferSize = otherArgs[1] || Infinity;
      return lift_1.operate(function(source, subscriber) {
        var bufferRecords = [];
        var restartOnEmit = false;
        var emit = function(record) {
          var buffer = record.buffer, subs = record.subs;
          subs.unsubscribe();
          arrRemove_1.arrRemove(bufferRecords, record);
          subscriber.next(buffer);
          restartOnEmit && startBuffer();
        };
        var startBuffer = function() {
          if (bufferRecords) {
            var subs = new Subscription_1.Subscription();
            subscriber.add(subs);
            var buffer = [];
            var record_1 = {
              buffer,
              subs
            };
            bufferRecords.push(record_1);
            executeSchedule_1.executeSchedule(subs, scheduler, function() {
              return emit(record_1);
            }, bufferTimeSpan);
          }
        };
        if (bufferCreationInterval !== null && bufferCreationInterval >= 0) {
          executeSchedule_1.executeSchedule(subscriber, scheduler, startBuffer, bufferCreationInterval, true);
        } else {
          restartOnEmit = true;
        }
        startBuffer();
        var bufferTimeSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var e_1, _a2;
          var recordsCopy = bufferRecords.slice();
          try {
            for (var recordsCopy_1 = __values(recordsCopy), recordsCopy_1_1 = recordsCopy_1.next(); !recordsCopy_1_1.done; recordsCopy_1_1 = recordsCopy_1.next()) {
              var record = recordsCopy_1_1.value;
              var buffer = record.buffer;
              buffer.push(value);
              maxBufferSize <= buffer.length && emit(record);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (recordsCopy_1_1 && !recordsCopy_1_1.done && (_a2 = recordsCopy_1.return)) _a2.call(recordsCopy_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
        }, function() {
          while (bufferRecords === null || bufferRecords === void 0 ? void 0 : bufferRecords.length) {
            subscriber.next(bufferRecords.shift().buffer);
          }
          bufferTimeSubscriber === null || bufferTimeSubscriber === void 0 ? void 0 : bufferTimeSubscriber.unsubscribe();
          subscriber.complete();
          subscriber.unsubscribe();
        }, void 0, function() {
          return bufferRecords = null;
        });
        source.subscribe(bufferTimeSubscriber);
      });
    }
    exports2.bufferTime = bufferTime;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferToggle.js
var require_bufferToggle = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferToggle.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bufferToggle = void 0;
    var Subscription_1 = require_Subscription();
    var lift_1 = require_lift();
    var innerFrom_1 = require_innerFrom();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var noop_1 = require_noop();
    var arrRemove_1 = require_arrRemove();
    function bufferToggle(openings, closingSelector) {
      return lift_1.operate(function(source, subscriber) {
        var buffers = [];
        innerFrom_1.innerFrom(openings).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(openValue) {
          var buffer = [];
          buffers.push(buffer);
          var closingSubscription = new Subscription_1.Subscription();
          var emitBuffer = function() {
            arrRemove_1.arrRemove(buffers, buffer);
            subscriber.next(buffer);
            closingSubscription.unsubscribe();
          };
          closingSubscription.add(innerFrom_1.innerFrom(closingSelector(openValue)).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, emitBuffer, noop_1.noop)));
        }, noop_1.noop));
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var e_1, _a;
          try {
            for (var buffers_1 = __values(buffers), buffers_1_1 = buffers_1.next(); !buffers_1_1.done; buffers_1_1 = buffers_1.next()) {
              var buffer = buffers_1_1.value;
              buffer.push(value);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (buffers_1_1 && !buffers_1_1.done && (_a = buffers_1.return)) _a.call(buffers_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
        }, function() {
          while (buffers.length > 0) {
            subscriber.next(buffers.shift());
          }
          subscriber.complete();
        }));
      });
    }
    exports2.bufferToggle = bufferToggle;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferWhen.js
var require_bufferWhen = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/bufferWhen.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.bufferWhen = void 0;
    var lift_1 = require_lift();
    var noop_1 = require_noop();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    function bufferWhen(closingSelector) {
      return lift_1.operate(function(source, subscriber) {
        var buffer = null;
        var closingSubscriber = null;
        var openBuffer = function() {
          closingSubscriber === null || closingSubscriber === void 0 ? void 0 : closingSubscriber.unsubscribe();
          var b = buffer;
          buffer = [];
          b && subscriber.next(b);
          innerFrom_1.innerFrom(closingSelector()).subscribe(closingSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, openBuffer, noop_1.noop));
        };
        openBuffer();
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return buffer === null || buffer === void 0 ? void 0 : buffer.push(value);
        }, function() {
          buffer && subscriber.next(buffer);
          subscriber.complete();
        }, void 0, function() {
          return buffer = closingSubscriber = null;
        }));
      });
    }
    exports2.bufferWhen = bufferWhen;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/catchError.js
var require_catchError = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/catchError.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.catchError = void 0;
    var innerFrom_1 = require_innerFrom();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var lift_1 = require_lift();
    function catchError2(selector) {
      return lift_1.operate(function(source, subscriber) {
        var innerSub = null;
        var syncUnsub = false;
        var handledResult;
        innerSub = source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, void 0, void 0, function(err) {
          handledResult = innerFrom_1.innerFrom(selector(err, catchError2(selector)(source)));
          if (innerSub) {
            innerSub.unsubscribe();
            innerSub = null;
            handledResult.subscribe(subscriber);
          } else {
            syncUnsub = true;
          }
        }));
        if (syncUnsub) {
          innerSub.unsubscribe();
          innerSub = null;
          handledResult.subscribe(subscriber);
        }
      });
    }
    exports2.catchError = catchError2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/scanInternals.js
var require_scanInternals = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/scanInternals.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scanInternals = void 0;
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function scanInternals(accumulator, seed, hasSeed, emitOnNext, emitBeforeComplete) {
      return function(source, subscriber) {
        var hasState = hasSeed;
        var state = seed;
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var i = index++;
          state = hasState ? accumulator(state, value, i) : (hasState = true, value);
          emitOnNext && subscriber.next(state);
        }, emitBeforeComplete && (function() {
          hasState && subscriber.next(state);
          subscriber.complete();
        })));
      };
    }
    exports2.scanInternals = scanInternals;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/reduce.js
var require_reduce = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/reduce.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.reduce = void 0;
    var scanInternals_1 = require_scanInternals();
    var lift_1 = require_lift();
    function reduce(accumulator, seed) {
      return lift_1.operate(scanInternals_1.scanInternals(accumulator, seed, arguments.length >= 2, false, true));
    }
    exports2.reduce = reduce;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/toArray.js
var require_toArray = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/toArray.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.toArray = void 0;
    var reduce_1 = require_reduce();
    var lift_1 = require_lift();
    var arrReducer = function(arr, value) {
      return arr.push(value), arr;
    };
    function toArray() {
      return lift_1.operate(function(source, subscriber) {
        reduce_1.reduce(arrReducer, [])(source).subscribe(subscriber);
      });
    }
    exports2.toArray = toArray;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/joinAllInternals.js
var require_joinAllInternals = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/joinAllInternals.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.joinAllInternals = void 0;
    var identity_1 = require_identity();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    var pipe_1 = require_pipe();
    var mergeMap_1 = require_mergeMap();
    var toArray_1 = require_toArray();
    function joinAllInternals(joinFn, project) {
      return pipe_1.pipe(toArray_1.toArray(), mergeMap_1.mergeMap(function(sources) {
        return joinFn(sources);
      }), project ? mapOneOrManyArgs_1.mapOneOrManyArgs(project) : identity_1.identity);
    }
    exports2.joinAllInternals = joinAllInternals;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineLatestAll.js
var require_combineLatestAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineLatestAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.combineLatestAll = void 0;
    var combineLatest_1 = require_combineLatest();
    var joinAllInternals_1 = require_joinAllInternals();
    function combineLatestAll(project) {
      return joinAllInternals_1.joinAllInternals(combineLatest_1.combineLatest, project);
    }
    exports2.combineLatestAll = combineLatestAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineAll.js
var require_combineAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.combineAll = void 0;
    var combineLatestAll_1 = require_combineLatestAll();
    exports2.combineAll = combineLatestAll_1.combineLatestAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineLatest.js
var require_combineLatest2 = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineLatest.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.combineLatest = void 0;
    var combineLatest_1 = require_combineLatest();
    var lift_1 = require_lift();
    var argsOrArgArray_1 = require_argsOrArgArray();
    var mapOneOrManyArgs_1 = require_mapOneOrManyArgs();
    var pipe_1 = require_pipe();
    var args_1 = require_args();
    function combineLatest() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var resultSelector = args_1.popResultSelector(args);
      return resultSelector ? pipe_1.pipe(combineLatest.apply(void 0, __spreadArray([], __read(args))), mapOneOrManyArgs_1.mapOneOrManyArgs(resultSelector)) : lift_1.operate(function(source, subscriber) {
        combineLatest_1.combineLatestInit(__spreadArray([source], __read(argsOrArgArray_1.argsOrArgArray(args))))(subscriber);
      });
    }
    exports2.combineLatest = combineLatest;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineLatestWith.js
var require_combineLatestWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/combineLatestWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.combineLatestWith = void 0;
    var combineLatest_1 = require_combineLatest2();
    function combineLatestWith() {
      var otherSources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
      }
      return combineLatest_1.combineLatest.apply(void 0, __spreadArray([], __read(otherSources)));
    }
    exports2.combineLatestWith = combineLatestWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatMap.js
var require_concatMap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatMap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.concatMap = void 0;
    var mergeMap_1 = require_mergeMap();
    var isFunction_1 = require_isFunction();
    function concatMap(project, resultSelector) {
      return isFunction_1.isFunction(resultSelector) ? mergeMap_1.mergeMap(project, resultSelector, 1) : mergeMap_1.mergeMap(project, 1);
    }
    exports2.concatMap = concatMap;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatMapTo.js
var require_concatMapTo = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatMapTo.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.concatMapTo = void 0;
    var concatMap_1 = require_concatMap();
    var isFunction_1 = require_isFunction();
    function concatMapTo(innerObservable, resultSelector) {
      return isFunction_1.isFunction(resultSelector) ? concatMap_1.concatMap(function() {
        return innerObservable;
      }, resultSelector) : concatMap_1.concatMap(function() {
        return innerObservable;
      });
    }
    exports2.concatMapTo = concatMapTo;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concat.js
var require_concat2 = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concat.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.concat = void 0;
    var lift_1 = require_lift();
    var concatAll_1 = require_concatAll();
    var args_1 = require_args();
    var from_1 = require_from();
    function concat() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var scheduler = args_1.popScheduler(args);
      return lift_1.operate(function(source, subscriber) {
        concatAll_1.concatAll()(from_1.from(__spreadArray([source], __read(args)), scheduler)).subscribe(subscriber);
      });
    }
    exports2.concat = concat;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatWith.js
var require_concatWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/concatWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.concatWith = void 0;
    var concat_1 = require_concat2();
    function concatWith() {
      var otherSources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
      }
      return concat_1.concat.apply(void 0, __spreadArray([], __read(otherSources)));
    }
    exports2.concatWith = concatWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/fromSubscribable.js
var require_fromSubscribable = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/observable/fromSubscribable.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.fromSubscribable = void 0;
    var Observable_1 = require_Observable();
    function fromSubscribable(subscribable) {
      return new Observable_1.Observable(function(subscriber) {
        return subscribable.subscribe(subscriber);
      });
    }
    exports2.fromSubscribable = fromSubscribable;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/connect.js
var require_connect = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/connect.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.connect = void 0;
    var Subject_1 = require_Subject();
    var innerFrom_1 = require_innerFrom();
    var lift_1 = require_lift();
    var fromSubscribable_1 = require_fromSubscribable();
    var DEFAULT_CONFIG = {
      connector: function() {
        return new Subject_1.Subject();
      }
    };
    function connect(selector, config) {
      if (config === void 0) {
        config = DEFAULT_CONFIG;
      }
      var connector = config.connector;
      return lift_1.operate(function(source, subscriber) {
        var subject = connector();
        innerFrom_1.innerFrom(selector(fromSubscribable_1.fromSubscribable(subject))).subscribe(subscriber);
        subscriber.add(source.subscribe(subject));
      });
    }
    exports2.connect = connect;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/count.js
var require_count = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/count.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.count = void 0;
    var reduce_1 = require_reduce();
    function count(predicate) {
      return reduce_1.reduce(function(total, value, i) {
        return !predicate || predicate(value, i) ? total + 1 : total;
      }, 0);
    }
    exports2.count = count;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/debounce.js
var require_debounce = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/debounce.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.debounce = void 0;
    var lift_1 = require_lift();
    var noop_1 = require_noop();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    function debounce(durationSelector) {
      return lift_1.operate(function(source, subscriber) {
        var hasValue = false;
        var lastValue = null;
        var durationSubscriber = null;
        var emit = function() {
          durationSubscriber === null || durationSubscriber === void 0 ? void 0 : durationSubscriber.unsubscribe();
          durationSubscriber = null;
          if (hasValue) {
            hasValue = false;
            var value = lastValue;
            lastValue = null;
            subscriber.next(value);
          }
        };
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          durationSubscriber === null || durationSubscriber === void 0 ? void 0 : durationSubscriber.unsubscribe();
          hasValue = true;
          lastValue = value;
          durationSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, emit, noop_1.noop);
          innerFrom_1.innerFrom(durationSelector(value)).subscribe(durationSubscriber);
        }, function() {
          emit();
          subscriber.complete();
        }, void 0, function() {
          lastValue = durationSubscriber = null;
        }));
      });
    }
    exports2.debounce = debounce;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/debounceTime.js
var require_debounceTime = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/debounceTime.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.debounceTime = void 0;
    var async_1 = require_async();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function debounceTime(dueTime, scheduler) {
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      return lift_1.operate(function(source, subscriber) {
        var activeTask = null;
        var lastValue = null;
        var lastTime = null;
        var emit = function() {
          if (activeTask) {
            activeTask.unsubscribe();
            activeTask = null;
            var value = lastValue;
            lastValue = null;
            subscriber.next(value);
          }
        };
        function emitWhenIdle() {
          var targetTime = lastTime + dueTime;
          var now = scheduler.now();
          if (now < targetTime) {
            activeTask = this.schedule(void 0, targetTime - now);
            subscriber.add(activeTask);
            return;
          }
          emit();
        }
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          lastValue = value;
          lastTime = scheduler.now();
          if (!activeTask) {
            activeTask = scheduler.schedule(emitWhenIdle, dueTime);
            subscriber.add(activeTask);
          }
        }, function() {
          emit();
          subscriber.complete();
        }, void 0, function() {
          lastValue = activeTask = null;
        }));
      });
    }
    exports2.debounceTime = debounceTime;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/defaultIfEmpty.js
var require_defaultIfEmpty = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/defaultIfEmpty.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.defaultIfEmpty = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function defaultIfEmpty(defaultValue) {
      return lift_1.operate(function(source, subscriber) {
        var hasValue = false;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          hasValue = true;
          subscriber.next(value);
        }, function() {
          if (!hasValue) {
            subscriber.next(defaultValue);
          }
          subscriber.complete();
        }));
      });
    }
    exports2.defaultIfEmpty = defaultIfEmpty;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/take.js
var require_take = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/take.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.take = void 0;
    var empty_1 = require_empty();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function take(count) {
      return count <= 0 ? function() {
        return empty_1.EMPTY;
      } : lift_1.operate(function(source, subscriber) {
        var seen = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          if (++seen <= count) {
            subscriber.next(value);
            if (count <= seen) {
              subscriber.complete();
            }
          }
        }));
      });
    }
    exports2.take = take;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/ignoreElements.js
var require_ignoreElements = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/ignoreElements.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ignoreElements = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var noop_1 = require_noop();
    function ignoreElements() {
      return lift_1.operate(function(source, subscriber) {
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, noop_1.noop));
      });
    }
    exports2.ignoreElements = ignoreElements;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mapTo.js
var require_mapTo = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mapTo.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mapTo = void 0;
    var map_1 = require_map();
    function mapTo(value) {
      return map_1.map(function() {
        return value;
      });
    }
    exports2.mapTo = mapTo;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/delayWhen.js
var require_delayWhen = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/delayWhen.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.delayWhen = void 0;
    var concat_1 = require_concat();
    var take_1 = require_take();
    var ignoreElements_1 = require_ignoreElements();
    var mapTo_1 = require_mapTo();
    var mergeMap_1 = require_mergeMap();
    var innerFrom_1 = require_innerFrom();
    function delayWhen(delayDurationSelector, subscriptionDelay) {
      if (subscriptionDelay) {
        return function(source) {
          return concat_1.concat(subscriptionDelay.pipe(take_1.take(1), ignoreElements_1.ignoreElements()), source.pipe(delayWhen(delayDurationSelector)));
        };
      }
      return mergeMap_1.mergeMap(function(value, index) {
        return innerFrom_1.innerFrom(delayDurationSelector(value, index)).pipe(take_1.take(1), mapTo_1.mapTo(value));
      });
    }
    exports2.delayWhen = delayWhen;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/delay.js
var require_delay = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/delay.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.delay = void 0;
    var async_1 = require_async();
    var delayWhen_1 = require_delayWhen();
    var timer_1 = require_timer();
    function delay(due, scheduler) {
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      var duration = timer_1.timer(due, scheduler);
      return delayWhen_1.delayWhen(function() {
        return duration;
      });
    }
    exports2.delay = delay;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/dematerialize.js
var require_dematerialize = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/dematerialize.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.dematerialize = void 0;
    var Notification_1 = require_Notification();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function dematerialize() {
      return lift_1.operate(function(source, subscriber) {
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(notification) {
          return Notification_1.observeNotification(notification, subscriber);
        }));
      });
    }
    exports2.dematerialize = dematerialize;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/distinct.js
var require_distinct = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/distinct.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.distinct = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var noop_1 = require_noop();
    var innerFrom_1 = require_innerFrom();
    function distinct(keySelector, flushes) {
      return lift_1.operate(function(source, subscriber) {
        var distinctKeys = /* @__PURE__ */ new Set();
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var key = keySelector ? keySelector(value) : value;
          if (!distinctKeys.has(key)) {
            distinctKeys.add(key);
            subscriber.next(value);
          }
        }));
        flushes && innerFrom_1.innerFrom(flushes).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          return distinctKeys.clear();
        }, noop_1.noop));
      });
    }
    exports2.distinct = distinct;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/distinctUntilChanged.js
var require_distinctUntilChanged = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/distinctUntilChanged.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.distinctUntilChanged = void 0;
    var identity_1 = require_identity();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function distinctUntilChanged(comparator, keySelector) {
      if (keySelector === void 0) {
        keySelector = identity_1.identity;
      }
      comparator = comparator !== null && comparator !== void 0 ? comparator : defaultCompare;
      return lift_1.operate(function(source, subscriber) {
        var previousKey;
        var first = true;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var currentKey = keySelector(value);
          if (first || !comparator(previousKey, currentKey)) {
            first = false;
            previousKey = currentKey;
            subscriber.next(value);
          }
        }));
      });
    }
    exports2.distinctUntilChanged = distinctUntilChanged;
    function defaultCompare(a, b) {
      return a === b;
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/distinctUntilKeyChanged.js
var require_distinctUntilKeyChanged = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/distinctUntilKeyChanged.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.distinctUntilKeyChanged = void 0;
    var distinctUntilChanged_1 = require_distinctUntilChanged();
    function distinctUntilKeyChanged(key, compare) {
      return distinctUntilChanged_1.distinctUntilChanged(function(x, y) {
        return compare ? compare(x[key], y[key]) : x[key] === y[key];
      });
    }
    exports2.distinctUntilKeyChanged = distinctUntilKeyChanged;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/throwIfEmpty.js
var require_throwIfEmpty = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/throwIfEmpty.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.throwIfEmpty = void 0;
    var EmptyError_1 = require_EmptyError();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function throwIfEmpty(errorFactory) {
      if (errorFactory === void 0) {
        errorFactory = defaultErrorFactory;
      }
      return lift_1.operate(function(source, subscriber) {
        var hasValue = false;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          hasValue = true;
          subscriber.next(value);
        }, function() {
          return hasValue ? subscriber.complete() : subscriber.error(errorFactory());
        }));
      });
    }
    exports2.throwIfEmpty = throwIfEmpty;
    function defaultErrorFactory() {
      return new EmptyError_1.EmptyError();
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/elementAt.js
var require_elementAt = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/elementAt.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.elementAt = void 0;
    var ArgumentOutOfRangeError_1 = require_ArgumentOutOfRangeError();
    var filter_1 = require_filter();
    var throwIfEmpty_1 = require_throwIfEmpty();
    var defaultIfEmpty_1 = require_defaultIfEmpty();
    var take_1 = require_take();
    function elementAt(index, defaultValue) {
      if (index < 0) {
        throw new ArgumentOutOfRangeError_1.ArgumentOutOfRangeError();
      }
      var hasDefaultValue = arguments.length >= 2;
      return function(source) {
        return source.pipe(filter_1.filter(function(v, i) {
          return i === index;
        }), take_1.take(1), hasDefaultValue ? defaultIfEmpty_1.defaultIfEmpty(defaultValue) : throwIfEmpty_1.throwIfEmpty(function() {
          return new ArgumentOutOfRangeError_1.ArgumentOutOfRangeError();
        }));
      };
    }
    exports2.elementAt = elementAt;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/endWith.js
var require_endWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/endWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.endWith = void 0;
    var concat_1 = require_concat();
    var of_1 = require_of();
    function endWith() {
      var values = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        values[_i] = arguments[_i];
      }
      return function(source) {
        return concat_1.concat(source, of_1.of.apply(void 0, __spreadArray([], __read(values))));
      };
    }
    exports2.endWith = endWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/every.js
var require_every = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/every.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.every = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function every(predicate, thisArg) {
      return lift_1.operate(function(source, subscriber) {
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          if (!predicate.call(thisArg, value, index++, source)) {
            subscriber.next(false);
            subscriber.complete();
          }
        }, function() {
          subscriber.next(true);
          subscriber.complete();
        }));
      });
    }
    exports2.every = every;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/exhaustMap.js
var require_exhaustMap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/exhaustMap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.exhaustMap = void 0;
    var map_1 = require_map();
    var innerFrom_1 = require_innerFrom();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function exhaustMap(project, resultSelector) {
      if (resultSelector) {
        return function(source) {
          return source.pipe(exhaustMap(function(a, i) {
            return innerFrom_1.innerFrom(project(a, i)).pipe(map_1.map(function(b, ii) {
              return resultSelector(a, b, i, ii);
            }));
          }));
        };
      }
      return lift_1.operate(function(source, subscriber) {
        var index = 0;
        var innerSub = null;
        var isComplete = false;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(outerValue) {
          if (!innerSub) {
            innerSub = OperatorSubscriber_1.createOperatorSubscriber(subscriber, void 0, function() {
              innerSub = null;
              isComplete && subscriber.complete();
            });
            innerFrom_1.innerFrom(project(outerValue, index++)).subscribe(innerSub);
          }
        }, function() {
          isComplete = true;
          !innerSub && subscriber.complete();
        }));
      });
    }
    exports2.exhaustMap = exhaustMap;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/exhaustAll.js
var require_exhaustAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/exhaustAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.exhaustAll = void 0;
    var exhaustMap_1 = require_exhaustMap();
    var identity_1 = require_identity();
    function exhaustAll() {
      return exhaustMap_1.exhaustMap(identity_1.identity);
    }
    exports2.exhaustAll = exhaustAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/exhaust.js
var require_exhaust = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/exhaust.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.exhaust = void 0;
    var exhaustAll_1 = require_exhaustAll();
    exports2.exhaust = exhaustAll_1.exhaustAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/expand.js
var require_expand = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/expand.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.expand = void 0;
    var lift_1 = require_lift();
    var mergeInternals_1 = require_mergeInternals();
    function expand(project, concurrent, scheduler) {
      if (concurrent === void 0) {
        concurrent = Infinity;
      }
      concurrent = (concurrent || 0) < 1 ? Infinity : concurrent;
      return lift_1.operate(function(source, subscriber) {
        return mergeInternals_1.mergeInternals(source, subscriber, project, concurrent, void 0, true, scheduler);
      });
    }
    exports2.expand = expand;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/finalize.js
var require_finalize = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/finalize.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.finalize = void 0;
    var lift_1 = require_lift();
    function finalize(callback) {
      return lift_1.operate(function(source, subscriber) {
        try {
          source.subscribe(subscriber);
        } finally {
          subscriber.add(callback);
        }
      });
    }
    exports2.finalize = finalize;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/find.js
var require_find = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/find.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createFind = exports2.find = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function find(predicate, thisArg) {
      return lift_1.operate(createFind(predicate, thisArg, "value"));
    }
    exports2.find = find;
    function createFind(predicate, thisArg, emit) {
      var findIndex = emit === "index";
      return function(source, subscriber) {
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var i = index++;
          if (predicate.call(thisArg, value, i, source)) {
            subscriber.next(findIndex ? i : value);
            subscriber.complete();
          }
        }, function() {
          subscriber.next(findIndex ? -1 : void 0);
          subscriber.complete();
        }));
      };
    }
    exports2.createFind = createFind;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/findIndex.js
var require_findIndex = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/findIndex.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.findIndex = void 0;
    var lift_1 = require_lift();
    var find_1 = require_find();
    function findIndex(predicate, thisArg) {
      return lift_1.operate(find_1.createFind(predicate, thisArg, "index"));
    }
    exports2.findIndex = findIndex;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/first.js
var require_first = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/first.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.first = void 0;
    var EmptyError_1 = require_EmptyError();
    var filter_1 = require_filter();
    var take_1 = require_take();
    var defaultIfEmpty_1 = require_defaultIfEmpty();
    var throwIfEmpty_1 = require_throwIfEmpty();
    var identity_1 = require_identity();
    function first(predicate, defaultValue) {
      var hasDefaultValue = arguments.length >= 2;
      return function(source) {
        return source.pipe(predicate ? filter_1.filter(function(v, i) {
          return predicate(v, i, source);
        }) : identity_1.identity, take_1.take(1), hasDefaultValue ? defaultIfEmpty_1.defaultIfEmpty(defaultValue) : throwIfEmpty_1.throwIfEmpty(function() {
          return new EmptyError_1.EmptyError();
        }));
      };
    }
    exports2.first = first;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/groupBy.js
var require_groupBy = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/groupBy.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.groupBy = void 0;
    var Observable_1 = require_Observable();
    var innerFrom_1 = require_innerFrom();
    var Subject_1 = require_Subject();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function groupBy(keySelector, elementOrOptions, duration, connector) {
      return lift_1.operate(function(source, subscriber) {
        var element;
        if (!elementOrOptions || typeof elementOrOptions === "function") {
          element = elementOrOptions;
        } else {
          duration = elementOrOptions.duration, element = elementOrOptions.element, connector = elementOrOptions.connector;
        }
        var groups = /* @__PURE__ */ new Map();
        var notify = function(cb) {
          groups.forEach(cb);
          cb(subscriber);
        };
        var handleError = function(err) {
          return notify(function(consumer) {
            return consumer.error(err);
          });
        };
        var activeGroups = 0;
        var teardownAttempted = false;
        var groupBySourceSubscriber = new OperatorSubscriber_1.OperatorSubscriber(subscriber, function(value) {
          try {
            var key_1 = keySelector(value);
            var group_1 = groups.get(key_1);
            if (!group_1) {
              groups.set(key_1, group_1 = connector ? connector() : new Subject_1.Subject());
              var grouped = createGroupedObservable(key_1, group_1);
              subscriber.next(grouped);
              if (duration) {
                var durationSubscriber_1 = OperatorSubscriber_1.createOperatorSubscriber(group_1, function() {
                  group_1.complete();
                  durationSubscriber_1 === null || durationSubscriber_1 === void 0 ? void 0 : durationSubscriber_1.unsubscribe();
                }, void 0, void 0, function() {
                  return groups.delete(key_1);
                });
                groupBySourceSubscriber.add(innerFrom_1.innerFrom(duration(grouped)).subscribe(durationSubscriber_1));
              }
            }
            group_1.next(element ? element(value) : value);
          } catch (err) {
            handleError(err);
          }
        }, function() {
          return notify(function(consumer) {
            return consumer.complete();
          });
        }, handleError, function() {
          return groups.clear();
        }, function() {
          teardownAttempted = true;
          return activeGroups === 0;
        });
        source.subscribe(groupBySourceSubscriber);
        function createGroupedObservable(key, groupSubject) {
          var result = new Observable_1.Observable(function(groupSubscriber) {
            activeGroups++;
            var innerSub = groupSubject.subscribe(groupSubscriber);
            return function() {
              innerSub.unsubscribe();
              --activeGroups === 0 && teardownAttempted && groupBySourceSubscriber.unsubscribe();
            };
          });
          result.key = key;
          return result;
        }
      });
    }
    exports2.groupBy = groupBy;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/isEmpty.js
var require_isEmpty = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/isEmpty.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isEmpty = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function isEmpty() {
      return lift_1.operate(function(source, subscriber) {
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          subscriber.next(false);
          subscriber.complete();
        }, function() {
          subscriber.next(true);
          subscriber.complete();
        }));
      });
    }
    exports2.isEmpty = isEmpty;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/takeLast.js
var require_takeLast = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/takeLast.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.takeLast = void 0;
    var empty_1 = require_empty();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function takeLast(count) {
      return count <= 0 ? function() {
        return empty_1.EMPTY;
      } : lift_1.operate(function(source, subscriber) {
        var buffer = [];
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          buffer.push(value);
          count < buffer.length && buffer.shift();
        }, function() {
          var e_1, _a;
          try {
            for (var buffer_1 = __values(buffer), buffer_1_1 = buffer_1.next(); !buffer_1_1.done; buffer_1_1 = buffer_1.next()) {
              var value = buffer_1_1.value;
              subscriber.next(value);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (buffer_1_1 && !buffer_1_1.done && (_a = buffer_1.return)) _a.call(buffer_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
          subscriber.complete();
        }, void 0, function() {
          buffer = null;
        }));
      });
    }
    exports2.takeLast = takeLast;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/last.js
var require_last = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/last.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.last = void 0;
    var EmptyError_1 = require_EmptyError();
    var filter_1 = require_filter();
    var takeLast_1 = require_takeLast();
    var throwIfEmpty_1 = require_throwIfEmpty();
    var defaultIfEmpty_1 = require_defaultIfEmpty();
    var identity_1 = require_identity();
    function last(predicate, defaultValue) {
      var hasDefaultValue = arguments.length >= 2;
      return function(source) {
        return source.pipe(predicate ? filter_1.filter(function(v, i) {
          return predicate(v, i, source);
        }) : identity_1.identity, takeLast_1.takeLast(1), hasDefaultValue ? defaultIfEmpty_1.defaultIfEmpty(defaultValue) : throwIfEmpty_1.throwIfEmpty(function() {
          return new EmptyError_1.EmptyError();
        }));
      };
    }
    exports2.last = last;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/materialize.js
var require_materialize = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/materialize.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.materialize = void 0;
    var Notification_1 = require_Notification();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function materialize() {
      return lift_1.operate(function(source, subscriber) {
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          subscriber.next(Notification_1.Notification.createNext(value));
        }, function() {
          subscriber.next(Notification_1.Notification.createComplete());
          subscriber.complete();
        }, function(err) {
          subscriber.next(Notification_1.Notification.createError(err));
          subscriber.complete();
        }));
      });
    }
    exports2.materialize = materialize;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/max.js
var require_max = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/max.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.max = void 0;
    var reduce_1 = require_reduce();
    var isFunction_1 = require_isFunction();
    function max(comparer) {
      return reduce_1.reduce(isFunction_1.isFunction(comparer) ? function(x, y) {
        return comparer(x, y) > 0 ? x : y;
      } : function(x, y) {
        return x > y ? x : y;
      });
    }
    exports2.max = max;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/flatMap.js
var require_flatMap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/flatMap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.flatMap = void 0;
    var mergeMap_1 = require_mergeMap();
    exports2.flatMap = mergeMap_1.mergeMap;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeMapTo.js
var require_mergeMapTo = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeMapTo.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeMapTo = void 0;
    var mergeMap_1 = require_mergeMap();
    var isFunction_1 = require_isFunction();
    function mergeMapTo(innerObservable, resultSelector, concurrent) {
      if (concurrent === void 0) {
        concurrent = Infinity;
      }
      if (isFunction_1.isFunction(resultSelector)) {
        return mergeMap_1.mergeMap(function() {
          return innerObservable;
        }, resultSelector, concurrent);
      }
      if (typeof resultSelector === "number") {
        concurrent = resultSelector;
      }
      return mergeMap_1.mergeMap(function() {
        return innerObservable;
      }, concurrent);
    }
    exports2.mergeMapTo = mergeMapTo;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeScan.js
var require_mergeScan = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeScan.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeScan = void 0;
    var lift_1 = require_lift();
    var mergeInternals_1 = require_mergeInternals();
    function mergeScan(accumulator, seed, concurrent) {
      if (concurrent === void 0) {
        concurrent = Infinity;
      }
      return lift_1.operate(function(source, subscriber) {
        var state = seed;
        return mergeInternals_1.mergeInternals(source, subscriber, function(value, index) {
          return accumulator(state, value, index);
        }, concurrent, function(value) {
          state = value;
        }, false, void 0, function() {
          return state = null;
        });
      });
    }
    exports2.mergeScan = mergeScan;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/merge.js
var require_merge2 = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/merge.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.merge = void 0;
    var lift_1 = require_lift();
    var mergeAll_1 = require_mergeAll();
    var args_1 = require_args();
    var from_1 = require_from();
    function merge() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      var scheduler = args_1.popScheduler(args);
      var concurrent = args_1.popNumber(args, Infinity);
      return lift_1.operate(function(source, subscriber) {
        mergeAll_1.mergeAll(concurrent)(from_1.from(__spreadArray([source], __read(args)), scheduler)).subscribe(subscriber);
      });
    }
    exports2.merge = merge;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeWith.js
var require_mergeWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/mergeWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeWith = void 0;
    var merge_1 = require_merge2();
    function mergeWith() {
      var otherSources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
      }
      return merge_1.merge.apply(void 0, __spreadArray([], __read(otherSources)));
    }
    exports2.mergeWith = mergeWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/min.js
var require_min = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/min.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.min = void 0;
    var reduce_1 = require_reduce();
    var isFunction_1 = require_isFunction();
    function min(comparer) {
      return reduce_1.reduce(isFunction_1.isFunction(comparer) ? function(x, y) {
        return comparer(x, y) < 0 ? x : y;
      } : function(x, y) {
        return x < y ? x : y;
      });
    }
    exports2.min = min;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/multicast.js
var require_multicast = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/multicast.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.multicast = void 0;
    var ConnectableObservable_1 = require_ConnectableObservable();
    var isFunction_1 = require_isFunction();
    var connect_1 = require_connect();
    function multicast(subjectOrSubjectFactory, selector) {
      var subjectFactory = isFunction_1.isFunction(subjectOrSubjectFactory) ? subjectOrSubjectFactory : function() {
        return subjectOrSubjectFactory;
      };
      if (isFunction_1.isFunction(selector)) {
        return connect_1.connect(selector, {
          connector: subjectFactory
        });
      }
      return function(source) {
        return new ConnectableObservable_1.ConnectableObservable(source, subjectFactory);
      };
    }
    exports2.multicast = multicast;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/onErrorResumeNextWith.js
var require_onErrorResumeNextWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/onErrorResumeNextWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.onErrorResumeNext = exports2.onErrorResumeNextWith = void 0;
    var argsOrArgArray_1 = require_argsOrArgArray();
    var onErrorResumeNext_1 = require_onErrorResumeNext();
    function onErrorResumeNextWith() {
      var sources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
      }
      var nextSources = argsOrArgArray_1.argsOrArgArray(sources);
      return function(source) {
        return onErrorResumeNext_1.onErrorResumeNext.apply(void 0, __spreadArray([source], __read(nextSources)));
      };
    }
    exports2.onErrorResumeNextWith = onErrorResumeNextWith;
    exports2.onErrorResumeNext = onErrorResumeNextWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/pairwise.js
var require_pairwise = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/pairwise.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.pairwise = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function pairwise() {
      return lift_1.operate(function(source, subscriber) {
        var prev;
        var hasPrev = false;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var p = prev;
          prev = value;
          hasPrev && subscriber.next([p, value]);
          hasPrev = true;
        }));
      });
    }
    exports2.pairwise = pairwise;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/pluck.js
var require_pluck = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/pluck.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.pluck = void 0;
    var map_1 = require_map();
    function pluck() {
      var properties = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        properties[_i] = arguments[_i];
      }
      var length = properties.length;
      if (length === 0) {
        throw new Error("list of properties cannot be empty.");
      }
      return map_1.map(function(x) {
        var currentProp = x;
        for (var i = 0; i < length; i++) {
          var p = currentProp === null || currentProp === void 0 ? void 0 : currentProp[properties[i]];
          if (typeof p !== "undefined") {
            currentProp = p;
          } else {
            return void 0;
          }
        }
        return currentProp;
      });
    }
    exports2.pluck = pluck;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publish.js
var require_publish = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publish.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.publish = void 0;
    var Subject_1 = require_Subject();
    var multicast_1 = require_multicast();
    var connect_1 = require_connect();
    function publish(selector) {
      return selector ? function(source) {
        return connect_1.connect(selector)(source);
      } : function(source) {
        return multicast_1.multicast(new Subject_1.Subject())(source);
      };
    }
    exports2.publish = publish;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publishBehavior.js
var require_publishBehavior = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publishBehavior.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.publishBehavior = void 0;
    var BehaviorSubject_1 = require_BehaviorSubject();
    var ConnectableObservable_1 = require_ConnectableObservable();
    function publishBehavior(initialValue) {
      return function(source) {
        var subject = new BehaviorSubject_1.BehaviorSubject(initialValue);
        return new ConnectableObservable_1.ConnectableObservable(source, function() {
          return subject;
        });
      };
    }
    exports2.publishBehavior = publishBehavior;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publishLast.js
var require_publishLast = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publishLast.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.publishLast = void 0;
    var AsyncSubject_1 = require_AsyncSubject();
    var ConnectableObservable_1 = require_ConnectableObservable();
    function publishLast() {
      return function(source) {
        var subject = new AsyncSubject_1.AsyncSubject();
        return new ConnectableObservable_1.ConnectableObservable(source, function() {
          return subject;
        });
      };
    }
    exports2.publishLast = publishLast;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publishReplay.js
var require_publishReplay = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/publishReplay.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.publishReplay = void 0;
    var ReplaySubject_1 = require_ReplaySubject();
    var multicast_1 = require_multicast();
    var isFunction_1 = require_isFunction();
    function publishReplay(bufferSize, windowTime, selectorOrScheduler, timestampProvider) {
      if (selectorOrScheduler && !isFunction_1.isFunction(selectorOrScheduler)) {
        timestampProvider = selectorOrScheduler;
      }
      var selector = isFunction_1.isFunction(selectorOrScheduler) ? selectorOrScheduler : void 0;
      return function(source) {
        return multicast_1.multicast(new ReplaySubject_1.ReplaySubject(bufferSize, windowTime, timestampProvider), selector)(source);
      };
    }
    exports2.publishReplay = publishReplay;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/raceWith.js
var require_raceWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/raceWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.raceWith = void 0;
    var race_1 = require_race();
    var lift_1 = require_lift();
    var identity_1 = require_identity();
    function raceWith() {
      var otherSources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
      }
      return !otherSources.length ? identity_1.identity : lift_1.operate(function(source, subscriber) {
        race_1.raceInit(__spreadArray([source], __read(otherSources)))(subscriber);
      });
    }
    exports2.raceWith = raceWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/repeat.js
var require_repeat = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/repeat.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.repeat = void 0;
    var empty_1 = require_empty();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    var timer_1 = require_timer();
    function repeat(countOrConfig) {
      var _a;
      var count = Infinity;
      var delay;
      if (countOrConfig != null) {
        if (typeof countOrConfig === "object") {
          _a = countOrConfig.count, count = _a === void 0 ? Infinity : _a, delay = countOrConfig.delay;
        } else {
          count = countOrConfig;
        }
      }
      return count <= 0 ? function() {
        return empty_1.EMPTY;
      } : lift_1.operate(function(source, subscriber) {
        var soFar = 0;
        var sourceSub;
        var resubscribe = function() {
          sourceSub === null || sourceSub === void 0 ? void 0 : sourceSub.unsubscribe();
          sourceSub = null;
          if (delay != null) {
            var notifier = typeof delay === "number" ? timer_1.timer(delay) : innerFrom_1.innerFrom(delay(soFar));
            var notifierSubscriber_1 = OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
              notifierSubscriber_1.unsubscribe();
              subscribeToSource();
            });
            notifier.subscribe(notifierSubscriber_1);
          } else {
            subscribeToSource();
          }
        };
        var subscribeToSource = function() {
          var syncUnsub = false;
          sourceSub = source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, void 0, function() {
            if (++soFar < count) {
              if (sourceSub) {
                resubscribe();
              } else {
                syncUnsub = true;
              }
            } else {
              subscriber.complete();
            }
          }));
          if (syncUnsub) {
            resubscribe();
          }
        };
        subscribeToSource();
      });
    }
    exports2.repeat = repeat;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/repeatWhen.js
var require_repeatWhen = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/repeatWhen.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.repeatWhen = void 0;
    var innerFrom_1 = require_innerFrom();
    var Subject_1 = require_Subject();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function repeatWhen(notifier) {
      return lift_1.operate(function(source, subscriber) {
        var innerSub;
        var syncResub = false;
        var completions$;
        var isNotifierComplete = false;
        var isMainComplete = false;
        var checkComplete = function() {
          return isMainComplete && isNotifierComplete && (subscriber.complete(), true);
        };
        var getCompletionSubject = function() {
          if (!completions$) {
            completions$ = new Subject_1.Subject();
            innerFrom_1.innerFrom(notifier(completions$)).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
              if (innerSub) {
                subscribeForRepeatWhen();
              } else {
                syncResub = true;
              }
            }, function() {
              isNotifierComplete = true;
              checkComplete();
            }));
          }
          return completions$;
        };
        var subscribeForRepeatWhen = function() {
          isMainComplete = false;
          innerSub = source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, void 0, function() {
            isMainComplete = true;
            !checkComplete() && getCompletionSubject().next();
          }));
          if (syncResub) {
            innerSub.unsubscribe();
            innerSub = null;
            syncResub = false;
            subscribeForRepeatWhen();
          }
        };
        subscribeForRepeatWhen();
      });
    }
    exports2.repeatWhen = repeatWhen;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/retry.js
var require_retry = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/retry.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.retry = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var identity_1 = require_identity();
    var timer_1 = require_timer();
    var innerFrom_1 = require_innerFrom();
    function retry(configOrCount) {
      if (configOrCount === void 0) {
        configOrCount = Infinity;
      }
      var config;
      if (configOrCount && typeof configOrCount === "object") {
        config = configOrCount;
      } else {
        config = {
          count: configOrCount
        };
      }
      var _a = config.count, count = _a === void 0 ? Infinity : _a, delay = config.delay, _b = config.resetOnSuccess, resetOnSuccess = _b === void 0 ? false : _b;
      return count <= 0 ? identity_1.identity : lift_1.operate(function(source, subscriber) {
        var soFar = 0;
        var innerSub;
        var subscribeForRetry = function() {
          var syncUnsub = false;
          innerSub = source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
            if (resetOnSuccess) {
              soFar = 0;
            }
            subscriber.next(value);
          }, void 0, function(err) {
            if (soFar++ < count) {
              var resub_1 = function() {
                if (innerSub) {
                  innerSub.unsubscribe();
                  innerSub = null;
                  subscribeForRetry();
                } else {
                  syncUnsub = true;
                }
              };
              if (delay != null) {
                var notifier = typeof delay === "number" ? timer_1.timer(delay) : innerFrom_1.innerFrom(delay(err, soFar));
                var notifierSubscriber_1 = OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
                  notifierSubscriber_1.unsubscribe();
                  resub_1();
                }, function() {
                  subscriber.complete();
                });
                notifier.subscribe(notifierSubscriber_1);
              } else {
                resub_1();
              }
            } else {
              subscriber.error(err);
            }
          }));
          if (syncUnsub) {
            innerSub.unsubscribe();
            innerSub = null;
            subscribeForRetry();
          }
        };
        subscribeForRetry();
      });
    }
    exports2.retry = retry;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/retryWhen.js
var require_retryWhen = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/retryWhen.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.retryWhen = void 0;
    var innerFrom_1 = require_innerFrom();
    var Subject_1 = require_Subject();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function retryWhen2(notifier) {
      return lift_1.operate(function(source, subscriber) {
        var innerSub;
        var syncResub = false;
        var errors$;
        var subscribeForRetryWhen = function() {
          innerSub = source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, void 0, void 0, function(err) {
            if (!errors$) {
              errors$ = new Subject_1.Subject();
              innerFrom_1.innerFrom(notifier(errors$)).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
                return innerSub ? subscribeForRetryWhen() : syncResub = true;
              }));
            }
            if (errors$) {
              errors$.next(err);
            }
          }));
          if (syncResub) {
            innerSub.unsubscribe();
            innerSub = null;
            syncResub = false;
            subscribeForRetryWhen();
          }
        };
        subscribeForRetryWhen();
      });
    }
    exports2.retryWhen = retryWhen2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/sample.js
var require_sample = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/sample.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.sample = void 0;
    var innerFrom_1 = require_innerFrom();
    var lift_1 = require_lift();
    var noop_1 = require_noop();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function sample(notifier) {
      return lift_1.operate(function(source, subscriber) {
        var hasValue = false;
        var lastValue = null;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          hasValue = true;
          lastValue = value;
        }));
        innerFrom_1.innerFrom(notifier).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          if (hasValue) {
            hasValue = false;
            var value = lastValue;
            lastValue = null;
            subscriber.next(value);
          }
        }, noop_1.noop));
      });
    }
    exports2.sample = sample;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/sampleTime.js
var require_sampleTime = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/sampleTime.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.sampleTime = void 0;
    var async_1 = require_async();
    var sample_1 = require_sample();
    var interval_1 = require_interval();
    function sampleTime(period, scheduler) {
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      return sample_1.sample(interval_1.interval(period, scheduler));
    }
    exports2.sampleTime = sampleTime;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/scan.js
var require_scan = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/scan.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.scan = void 0;
    var lift_1 = require_lift();
    var scanInternals_1 = require_scanInternals();
    function scan(accumulator, seed) {
      return lift_1.operate(scanInternals_1.scanInternals(accumulator, seed, arguments.length >= 2, true));
    }
    exports2.scan = scan;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/sequenceEqual.js
var require_sequenceEqual = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/sequenceEqual.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.sequenceEqual = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    function sequenceEqual(compareTo, comparator) {
      if (comparator === void 0) {
        comparator = function(a, b) {
          return a === b;
        };
      }
      return lift_1.operate(function(source, subscriber) {
        var aState = createState();
        var bState = createState();
        var emit = function(isEqual) {
          subscriber.next(isEqual);
          subscriber.complete();
        };
        var createSubscriber = function(selfState, otherState) {
          var sequenceEqualSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(a) {
            var buffer = otherState.buffer, complete = otherState.complete;
            if (buffer.length === 0) {
              complete ? emit(false) : selfState.buffer.push(a);
            } else {
              !comparator(a, buffer.shift()) && emit(false);
            }
          }, function() {
            selfState.complete = true;
            var complete = otherState.complete, buffer = otherState.buffer;
            complete && emit(buffer.length === 0);
            sequenceEqualSubscriber === null || sequenceEqualSubscriber === void 0 ? void 0 : sequenceEqualSubscriber.unsubscribe();
          });
          return sequenceEqualSubscriber;
        };
        source.subscribe(createSubscriber(aState, bState));
        innerFrom_1.innerFrom(compareTo).subscribe(createSubscriber(bState, aState));
      });
    }
    exports2.sequenceEqual = sequenceEqual;
    function createState() {
      return {
        buffer: [],
        complete: false
      };
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/share.js
var require_share = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/share.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.share = void 0;
    var innerFrom_1 = require_innerFrom();
    var Subject_1 = require_Subject();
    var Subscriber_1 = require_Subscriber();
    var lift_1 = require_lift();
    function share(options) {
      if (options === void 0) {
        options = {};
      }
      var _a = options.connector, connector = _a === void 0 ? function() {
        return new Subject_1.Subject();
      } : _a, _b = options.resetOnError, resetOnError = _b === void 0 ? true : _b, _c = options.resetOnComplete, resetOnComplete = _c === void 0 ? true : _c, _d = options.resetOnRefCountZero, resetOnRefCountZero = _d === void 0 ? true : _d;
      return function(wrapperSource) {
        var connection;
        var resetConnection;
        var subject;
        var refCount = 0;
        var hasCompleted = false;
        var hasErrored = false;
        var cancelReset = function() {
          resetConnection === null || resetConnection === void 0 ? void 0 : resetConnection.unsubscribe();
          resetConnection = void 0;
        };
        var reset = function() {
          cancelReset();
          connection = subject = void 0;
          hasCompleted = hasErrored = false;
        };
        var resetAndUnsubscribe = function() {
          var conn = connection;
          reset();
          conn === null || conn === void 0 ? void 0 : conn.unsubscribe();
        };
        return lift_1.operate(function(source, subscriber) {
          refCount++;
          if (!hasErrored && !hasCompleted) {
            cancelReset();
          }
          var dest = subject = subject !== null && subject !== void 0 ? subject : connector();
          subscriber.add(function() {
            refCount--;
            if (refCount === 0 && !hasErrored && !hasCompleted) {
              resetConnection = handleReset(resetAndUnsubscribe, resetOnRefCountZero);
            }
          });
          dest.subscribe(subscriber);
          if (!connection && refCount > 0) {
            connection = new Subscriber_1.SafeSubscriber({
              next: function(value) {
                return dest.next(value);
              },
              error: function(err) {
                hasErrored = true;
                cancelReset();
                resetConnection = handleReset(reset, resetOnError, err);
                dest.error(err);
              },
              complete: function() {
                hasCompleted = true;
                cancelReset();
                resetConnection = handleReset(reset, resetOnComplete);
                dest.complete();
              }
            });
            innerFrom_1.innerFrom(source).subscribe(connection);
          }
        })(wrapperSource);
      };
    }
    exports2.share = share;
    function handleReset(reset, on) {
      var args = [];
      for (var _i = 2; _i < arguments.length; _i++) {
        args[_i - 2] = arguments[_i];
      }
      if (on === true) {
        reset();
        return;
      }
      if (on === false) {
        return;
      }
      var onSubscriber = new Subscriber_1.SafeSubscriber({
        next: function() {
          onSubscriber.unsubscribe();
          reset();
        }
      });
      return innerFrom_1.innerFrom(on.apply(void 0, __spreadArray([], __read(args)))).subscribe(onSubscriber);
    }
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/shareReplay.js
var require_shareReplay = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/shareReplay.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.shareReplay = void 0;
    var ReplaySubject_1 = require_ReplaySubject();
    var share_1 = require_share();
    function shareReplay(configOrBufferSize, windowTime, scheduler) {
      var _a, _b, _c;
      var bufferSize;
      var refCount = false;
      if (configOrBufferSize && typeof configOrBufferSize === "object") {
        _a = configOrBufferSize.bufferSize, bufferSize = _a === void 0 ? Infinity : _a, _b = configOrBufferSize.windowTime, windowTime = _b === void 0 ? Infinity : _b, _c = configOrBufferSize.refCount, refCount = _c === void 0 ? false : _c, scheduler = configOrBufferSize.scheduler;
      } else {
        bufferSize = configOrBufferSize !== null && configOrBufferSize !== void 0 ? configOrBufferSize : Infinity;
      }
      return share_1.share({
        connector: function() {
          return new ReplaySubject_1.ReplaySubject(bufferSize, windowTime, scheduler);
        },
        resetOnError: true,
        resetOnComplete: false,
        resetOnRefCountZero: refCount
      });
    }
    exports2.shareReplay = shareReplay;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/single.js
var require_single = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/single.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.single = void 0;
    var EmptyError_1 = require_EmptyError();
    var SequenceError_1 = require_SequenceError();
    var NotFoundError_1 = require_NotFoundError();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function single(predicate) {
      return lift_1.operate(function(source, subscriber) {
        var hasValue = false;
        var singleValue;
        var seenValue = false;
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          seenValue = true;
          if (!predicate || predicate(value, index++, source)) {
            hasValue && subscriber.error(new SequenceError_1.SequenceError("Too many matching values"));
            hasValue = true;
            singleValue = value;
          }
        }, function() {
          if (hasValue) {
            subscriber.next(singleValue);
            subscriber.complete();
          } else {
            subscriber.error(seenValue ? new NotFoundError_1.NotFoundError("No matching values") : new EmptyError_1.EmptyError());
          }
        }));
      });
    }
    exports2.single = single;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skip.js
var require_skip = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skip.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.skip = void 0;
    var filter_1 = require_filter();
    function skip(count) {
      return filter_1.filter(function(_, index) {
        return count <= index;
      });
    }
    exports2.skip = skip;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skipLast.js
var require_skipLast = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skipLast.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.skipLast = void 0;
    var identity_1 = require_identity();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function skipLast(skipCount) {
      return skipCount <= 0 ? identity_1.identity : lift_1.operate(function(source, subscriber) {
        var ring = new Array(skipCount);
        var seen = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var valueIndex = seen++;
          if (valueIndex < skipCount) {
            ring[valueIndex] = value;
          } else {
            var index = valueIndex % skipCount;
            var oldValue = ring[index];
            ring[index] = value;
            subscriber.next(oldValue);
          }
        }));
        return function() {
          ring = null;
        };
      });
    }
    exports2.skipLast = skipLast;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skipUntil.js
var require_skipUntil = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skipUntil.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.skipUntil = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    var noop_1 = require_noop();
    function skipUntil(notifier) {
      return lift_1.operate(function(source, subscriber) {
        var taking = false;
        var skipSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          skipSubscriber === null || skipSubscriber === void 0 ? void 0 : skipSubscriber.unsubscribe();
          taking = true;
        }, noop_1.noop);
        innerFrom_1.innerFrom(notifier).subscribe(skipSubscriber);
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return taking && subscriber.next(value);
        }));
      });
    }
    exports2.skipUntil = skipUntil;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skipWhile.js
var require_skipWhile = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/skipWhile.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.skipWhile = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function skipWhile(predicate) {
      return lift_1.operate(function(source, subscriber) {
        var taking = false;
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return (taking || (taking = !predicate(value, index++))) && subscriber.next(value);
        }));
      });
    }
    exports2.skipWhile = skipWhile;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/startWith.js
var require_startWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/startWith.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.startWith = void 0;
    var concat_1 = require_concat();
    var args_1 = require_args();
    var lift_1 = require_lift();
    function startWith() {
      var values = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        values[_i] = arguments[_i];
      }
      var scheduler = args_1.popScheduler(values);
      return lift_1.operate(function(source, subscriber) {
        (scheduler ? concat_1.concat(values, source, scheduler) : concat_1.concat(values, source)).subscribe(subscriber);
      });
    }
    exports2.startWith = startWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchMap.js
var require_switchMap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchMap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.switchMap = void 0;
    var innerFrom_1 = require_innerFrom();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function switchMap2(project, resultSelector) {
      return lift_1.operate(function(source, subscriber) {
        var innerSubscriber = null;
        var index = 0;
        var isComplete = false;
        var checkComplete = function() {
          return isComplete && !innerSubscriber && subscriber.complete();
        };
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          innerSubscriber === null || innerSubscriber === void 0 ? void 0 : innerSubscriber.unsubscribe();
          var innerIndex = 0;
          var outerIndex = index++;
          innerFrom_1.innerFrom(project(value, outerIndex)).subscribe(innerSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(innerValue) {
            return subscriber.next(resultSelector ? resultSelector(value, innerValue, outerIndex, innerIndex++) : innerValue);
          }, function() {
            innerSubscriber = null;
            checkComplete();
          }));
        }, function() {
          isComplete = true;
          checkComplete();
        }));
      });
    }
    exports2.switchMap = switchMap2;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchAll.js
var require_switchAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.switchAll = void 0;
    var switchMap_1 = require_switchMap();
    var identity_1 = require_identity();
    function switchAll() {
      return switchMap_1.switchMap(identity_1.identity);
    }
    exports2.switchAll = switchAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchMapTo.js
var require_switchMapTo = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchMapTo.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.switchMapTo = void 0;
    var switchMap_1 = require_switchMap();
    var isFunction_1 = require_isFunction();
    function switchMapTo(innerObservable, resultSelector) {
      return isFunction_1.isFunction(resultSelector) ? switchMap_1.switchMap(function() {
        return innerObservable;
      }, resultSelector) : switchMap_1.switchMap(function() {
        return innerObservable;
      });
    }
    exports2.switchMapTo = switchMapTo;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchScan.js
var require_switchScan = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/switchScan.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.switchScan = void 0;
    var switchMap_1 = require_switchMap();
    var lift_1 = require_lift();
    function switchScan(accumulator, seed) {
      return lift_1.operate(function(source, subscriber) {
        var state = seed;
        switchMap_1.switchMap(function(value, index) {
          return accumulator(state, value, index);
        }, function(_, innerValue) {
          return state = innerValue, innerValue;
        })(source).subscribe(subscriber);
        return function() {
          state = null;
        };
      });
    }
    exports2.switchScan = switchScan;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/takeUntil.js
var require_takeUntil = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/takeUntil.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.takeUntil = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    var noop_1 = require_noop();
    function takeUntil(notifier) {
      return lift_1.operate(function(source, subscriber) {
        innerFrom_1.innerFrom(notifier).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          return subscriber.complete();
        }, noop_1.noop));
        !subscriber.closed && source.subscribe(subscriber);
      });
    }
    exports2.takeUntil = takeUntil;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/takeWhile.js
var require_takeWhile = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/takeWhile.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.takeWhile = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function takeWhile(predicate, inclusive) {
      if (inclusive === void 0) {
        inclusive = false;
      }
      return lift_1.operate(function(source, subscriber) {
        var index = 0;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var result = predicate(value, index++);
          (result || inclusive) && subscriber.next(value);
          !result && subscriber.complete();
        }));
      });
    }
    exports2.takeWhile = takeWhile;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/tap.js
var require_tap = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/tap.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.tap = void 0;
    var isFunction_1 = require_isFunction();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var identity_1 = require_identity();
    function tap(observerOrNext, error, complete) {
      var tapObserver = isFunction_1.isFunction(observerOrNext) || error || complete ? { next: observerOrNext, error, complete } : observerOrNext;
      return tapObserver ? lift_1.operate(function(source, subscriber) {
        var _a;
        (_a = tapObserver.subscribe) === null || _a === void 0 ? void 0 : _a.call(tapObserver);
        var isUnsub = true;
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var _a2;
          (_a2 = tapObserver.next) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver, value);
          subscriber.next(value);
        }, function() {
          var _a2;
          isUnsub = false;
          (_a2 = tapObserver.complete) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver);
          subscriber.complete();
        }, function(err) {
          var _a2;
          isUnsub = false;
          (_a2 = tapObserver.error) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver, err);
          subscriber.error(err);
        }, function() {
          var _a2, _b;
          if (isUnsub) {
            (_a2 = tapObserver.unsubscribe) === null || _a2 === void 0 ? void 0 : _a2.call(tapObserver);
          }
          (_b = tapObserver.finalize) === null || _b === void 0 ? void 0 : _b.call(tapObserver);
        }));
      }) : identity_1.identity;
    }
    exports2.tap = tap;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/throttle.js
var require_throttle = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/throttle.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.throttle = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    function throttle(durationSelector, config) {
      return lift_1.operate(function(source, subscriber) {
        var _a = config !== null && config !== void 0 ? config : {}, _b = _a.leading, leading = _b === void 0 ? true : _b, _c = _a.trailing, trailing = _c === void 0 ? false : _c;
        var hasValue = false;
        var sendValue = null;
        var throttled = null;
        var isComplete = false;
        var endThrottling = function() {
          throttled === null || throttled === void 0 ? void 0 : throttled.unsubscribe();
          throttled = null;
          if (trailing) {
            send();
            isComplete && subscriber.complete();
          }
        };
        var cleanupThrottling = function() {
          throttled = null;
          isComplete && subscriber.complete();
        };
        var startThrottle = function(value) {
          return throttled = innerFrom_1.innerFrom(durationSelector(value)).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, endThrottling, cleanupThrottling));
        };
        var send = function() {
          if (hasValue) {
            hasValue = false;
            var value = sendValue;
            sendValue = null;
            subscriber.next(value);
            !isComplete && startThrottle(value);
          }
        };
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          hasValue = true;
          sendValue = value;
          !(throttled && !throttled.closed) && (leading ? send() : startThrottle(value));
        }, function() {
          isComplete = true;
          !(trailing && hasValue && throttled && !throttled.closed) && subscriber.complete();
        }));
      });
    }
    exports2.throttle = throttle;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/throttleTime.js
var require_throttleTime = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/throttleTime.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.throttleTime = void 0;
    var async_1 = require_async();
    var throttle_1 = require_throttle();
    var timer_1 = require_timer();
    function throttleTime(duration, scheduler, config) {
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      var duration$ = timer_1.timer(duration, scheduler);
      return throttle_1.throttle(function() {
        return duration$;
      }, config);
    }
    exports2.throttleTime = throttleTime;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timeInterval.js
var require_timeInterval = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timeInterval.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.TimeInterval = exports2.timeInterval = void 0;
    var async_1 = require_async();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function timeInterval(scheduler) {
      if (scheduler === void 0) {
        scheduler = async_1.asyncScheduler;
      }
      return lift_1.operate(function(source, subscriber) {
        var last = scheduler.now();
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var now = scheduler.now();
          var interval = now - last;
          last = now;
          subscriber.next(new TimeInterval(value, interval));
        }));
      });
    }
    exports2.timeInterval = timeInterval;
    var TimeInterval = /* @__PURE__ */ (function() {
      function TimeInterval2(value, interval) {
        this.value = value;
        this.interval = interval;
      }
      return TimeInterval2;
    })();
    exports2.TimeInterval = TimeInterval;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timeoutWith.js
var require_timeoutWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timeoutWith.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.timeoutWith = void 0;
    var async_1 = require_async();
    var isDate_1 = require_isDate();
    var timeout_1 = require_timeout();
    function timeoutWith(due, withObservable, scheduler) {
      var first;
      var each;
      var _with;
      scheduler = scheduler !== null && scheduler !== void 0 ? scheduler : async_1.async;
      if (isDate_1.isValidDate(due)) {
        first = due;
      } else if (typeof due === "number") {
        each = due;
      }
      if (withObservable) {
        _with = function() {
          return withObservable;
        };
      } else {
        throw new TypeError("No observable provided to switch to");
      }
      if (first == null && each == null) {
        throw new TypeError("No timeout provided.");
      }
      return timeout_1.timeout({
        first,
        each,
        scheduler,
        with: _with
      });
    }
    exports2.timeoutWith = timeoutWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timestamp.js
var require_timestamp = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/timestamp.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.timestamp = void 0;
    var dateTimestampProvider_1 = require_dateTimestampProvider();
    var map_1 = require_map();
    function timestamp(timestampProvider) {
      if (timestampProvider === void 0) {
        timestampProvider = dateTimestampProvider_1.dateTimestampProvider;
      }
      return map_1.map(function(value) {
        return { value, timestamp: timestampProvider.now() };
      });
    }
    exports2.timestamp = timestamp;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/window.js
var require_window = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/window.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.window = void 0;
    var Subject_1 = require_Subject();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var noop_1 = require_noop();
    var innerFrom_1 = require_innerFrom();
    function window(windowBoundaries) {
      return lift_1.operate(function(source, subscriber) {
        var windowSubject = new Subject_1.Subject();
        subscriber.next(windowSubject.asObservable());
        var errorHandler = function(err) {
          windowSubject.error(err);
          subscriber.error(err);
        };
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return windowSubject === null || windowSubject === void 0 ? void 0 : windowSubject.next(value);
        }, function() {
          windowSubject.complete();
          subscriber.complete();
        }, errorHandler));
        innerFrom_1.innerFrom(windowBoundaries).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function() {
          windowSubject.complete();
          subscriber.next(windowSubject = new Subject_1.Subject());
        }, noop_1.noop, errorHandler));
        return function() {
          windowSubject === null || windowSubject === void 0 ? void 0 : windowSubject.unsubscribe();
          windowSubject = null;
        };
      });
    }
    exports2.window = window;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowCount.js
var require_windowCount = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowCount.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.windowCount = void 0;
    var Subject_1 = require_Subject();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    function windowCount(windowSize, startWindowEvery) {
      if (startWindowEvery === void 0) {
        startWindowEvery = 0;
      }
      var startEvery = startWindowEvery > 0 ? startWindowEvery : windowSize;
      return lift_1.operate(function(source, subscriber) {
        var windows = [new Subject_1.Subject()];
        var starts = [];
        var count = 0;
        subscriber.next(windows[0].asObservable());
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var e_1, _a;
          try {
            for (var windows_1 = __values(windows), windows_1_1 = windows_1.next(); !windows_1_1.done; windows_1_1 = windows_1.next()) {
              var window_1 = windows_1_1.value;
              window_1.next(value);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (windows_1_1 && !windows_1_1.done && (_a = windows_1.return)) _a.call(windows_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
          var c = count - windowSize + 1;
          if (c >= 0 && c % startEvery === 0) {
            windows.shift().complete();
          }
          if (++count % startEvery === 0) {
            var window_2 = new Subject_1.Subject();
            windows.push(window_2);
            subscriber.next(window_2.asObservable());
          }
        }, function() {
          while (windows.length > 0) {
            windows.shift().complete();
          }
          subscriber.complete();
        }, function(err) {
          while (windows.length > 0) {
            windows.shift().error(err);
          }
          subscriber.error(err);
        }, function() {
          starts = null;
          windows = null;
        }));
      });
    }
    exports2.windowCount = windowCount;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowTime.js
var require_windowTime = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowTime.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.windowTime = void 0;
    var Subject_1 = require_Subject();
    var async_1 = require_async();
    var Subscription_1 = require_Subscription();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var arrRemove_1 = require_arrRemove();
    var args_1 = require_args();
    var executeSchedule_1 = require_executeSchedule();
    function windowTime(windowTimeSpan) {
      var _a, _b;
      var otherArgs = [];
      for (var _i = 1; _i < arguments.length; _i++) {
        otherArgs[_i - 1] = arguments[_i];
      }
      var scheduler = (_a = args_1.popScheduler(otherArgs)) !== null && _a !== void 0 ? _a : async_1.asyncScheduler;
      var windowCreationInterval = (_b = otherArgs[0]) !== null && _b !== void 0 ? _b : null;
      var maxWindowSize = otherArgs[1] || Infinity;
      return lift_1.operate(function(source, subscriber) {
        var windowRecords = [];
        var restartOnClose = false;
        var closeWindow = function(record) {
          var window = record.window, subs = record.subs;
          window.complete();
          subs.unsubscribe();
          arrRemove_1.arrRemove(windowRecords, record);
          restartOnClose && startWindow();
        };
        var startWindow = function() {
          if (windowRecords) {
            var subs = new Subscription_1.Subscription();
            subscriber.add(subs);
            var window_1 = new Subject_1.Subject();
            var record_1 = {
              window: window_1,
              subs,
              seen: 0
            };
            windowRecords.push(record_1);
            subscriber.next(window_1.asObservable());
            executeSchedule_1.executeSchedule(subs, scheduler, function() {
              return closeWindow(record_1);
            }, windowTimeSpan);
          }
        };
        if (windowCreationInterval !== null && windowCreationInterval >= 0) {
          executeSchedule_1.executeSchedule(subscriber, scheduler, startWindow, windowCreationInterval, true);
        } else {
          restartOnClose = true;
        }
        startWindow();
        var loop = function(cb) {
          return windowRecords.slice().forEach(cb);
        };
        var terminate = function(cb) {
          loop(function(_a2) {
            var window = _a2.window;
            return cb(window);
          });
          cb(subscriber);
          subscriber.unsubscribe();
        };
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          loop(function(record) {
            record.window.next(value);
            maxWindowSize <= ++record.seen && closeWindow(record);
          });
        }, function() {
          return terminate(function(consumer) {
            return consumer.complete();
          });
        }, function(err) {
          return terminate(function(consumer) {
            return consumer.error(err);
          });
        }));
        return function() {
          windowRecords = null;
        };
      });
    }
    exports2.windowTime = windowTime;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowToggle.js
var require_windowToggle = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowToggle.js"(exports2) {
    "use strict";
    var __values = exports2 && exports2.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.windowToggle = void 0;
    var Subject_1 = require_Subject();
    var Subscription_1 = require_Subscription();
    var lift_1 = require_lift();
    var innerFrom_1 = require_innerFrom();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var noop_1 = require_noop();
    var arrRemove_1 = require_arrRemove();
    function windowToggle(openings, closingSelector) {
      return lift_1.operate(function(source, subscriber) {
        var windows = [];
        var handleError = function(err) {
          while (0 < windows.length) {
            windows.shift().error(err);
          }
          subscriber.error(err);
        };
        innerFrom_1.innerFrom(openings).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(openValue) {
          var window = new Subject_1.Subject();
          windows.push(window);
          var closingSubscription = new Subscription_1.Subscription();
          var closeWindow = function() {
            arrRemove_1.arrRemove(windows, window);
            window.complete();
            closingSubscription.unsubscribe();
          };
          var closingNotifier;
          try {
            closingNotifier = innerFrom_1.innerFrom(closingSelector(openValue));
          } catch (err) {
            handleError(err);
            return;
          }
          subscriber.next(window.asObservable());
          closingSubscription.add(closingNotifier.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, closeWindow, noop_1.noop, handleError)));
        }, noop_1.noop));
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          var e_1, _a;
          var windowsCopy = windows.slice();
          try {
            for (var windowsCopy_1 = __values(windowsCopy), windowsCopy_1_1 = windowsCopy_1.next(); !windowsCopy_1_1.done; windowsCopy_1_1 = windowsCopy_1.next()) {
              var window_1 = windowsCopy_1_1.value;
              window_1.next(value);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (windowsCopy_1_1 && !windowsCopy_1_1.done && (_a = windowsCopy_1.return)) _a.call(windowsCopy_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
        }, function() {
          while (0 < windows.length) {
            windows.shift().complete();
          }
          subscriber.complete();
        }, handleError, function() {
          while (0 < windows.length) {
            windows.shift().unsubscribe();
          }
        }));
      });
    }
    exports2.windowToggle = windowToggle;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowWhen.js
var require_windowWhen = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/windowWhen.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.windowWhen = void 0;
    var Subject_1 = require_Subject();
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    function windowWhen(closingSelector) {
      return lift_1.operate(function(source, subscriber) {
        var window;
        var closingSubscriber;
        var handleError = function(err) {
          window.error(err);
          subscriber.error(err);
        };
        var openWindow = function() {
          closingSubscriber === null || closingSubscriber === void 0 ? void 0 : closingSubscriber.unsubscribe();
          window === null || window === void 0 ? void 0 : window.complete();
          window = new Subject_1.Subject();
          subscriber.next(window.asObservable());
          var closingNotifier;
          try {
            closingNotifier = innerFrom_1.innerFrom(closingSelector());
          } catch (err) {
            handleError(err);
            return;
          }
          closingNotifier.subscribe(closingSubscriber = OperatorSubscriber_1.createOperatorSubscriber(subscriber, openWindow, openWindow, handleError));
        };
        openWindow();
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          return window.next(value);
        }, function() {
          window.complete();
          subscriber.complete();
        }, handleError, function() {
          closingSubscriber === null || closingSubscriber === void 0 ? void 0 : closingSubscriber.unsubscribe();
          window = null;
        }));
      });
    }
    exports2.windowWhen = windowWhen;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/withLatestFrom.js
var require_withLatestFrom = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/withLatestFrom.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.withLatestFrom = void 0;
    var lift_1 = require_lift();
    var OperatorSubscriber_1 = require_OperatorSubscriber();
    var innerFrom_1 = require_innerFrom();
    var identity_1 = require_identity();
    var noop_1 = require_noop();
    var args_1 = require_args();
    function withLatestFrom() {
      var inputs = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        inputs[_i] = arguments[_i];
      }
      var project = args_1.popResultSelector(inputs);
      return lift_1.operate(function(source, subscriber) {
        var len = inputs.length;
        var otherValues = new Array(len);
        var hasValue = inputs.map(function() {
          return false;
        });
        var ready = false;
        var _loop_1 = function(i2) {
          innerFrom_1.innerFrom(inputs[i2]).subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
            otherValues[i2] = value;
            if (!ready && !hasValue[i2]) {
              hasValue[i2] = true;
              (ready = hasValue.every(identity_1.identity)) && (hasValue = null);
            }
          }, noop_1.noop));
        };
        for (var i = 0; i < len; i++) {
          _loop_1(i);
        }
        source.subscribe(OperatorSubscriber_1.createOperatorSubscriber(subscriber, function(value) {
          if (ready) {
            var values = __spreadArray([value], __read(otherValues));
            subscriber.next(project ? project.apply(void 0, __spreadArray([], __read(values))) : values);
          }
        }));
      });
    }
    exports2.withLatestFrom = withLatestFrom;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/zipAll.js
var require_zipAll = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/zipAll.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.zipAll = void 0;
    var zip_1 = require_zip();
    var joinAllInternals_1 = require_joinAllInternals();
    function zipAll(project) {
      return joinAllInternals_1.joinAllInternals(zip_1.zip, project);
    }
    exports2.zipAll = zipAll;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/zip.js
var require_zip2 = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/zip.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.zip = void 0;
    var zip_1 = require_zip();
    var lift_1 = require_lift();
    function zip() {
      var sources = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
      }
      return lift_1.operate(function(source, subscriber) {
        zip_1.zip.apply(void 0, __spreadArray([source], __read(sources))).subscribe(subscriber);
      });
    }
    exports2.zip = zip;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/zipWith.js
var require_zipWith = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/zipWith.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.zipWith = void 0;
    var zip_1 = require_zip2();
    function zipWith() {
      var otherInputs = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        otherInputs[_i] = arguments[_i];
      }
      return zip_1.zip.apply(void 0, __spreadArray([], __read(otherInputs)));
    }
    exports2.zipWith = zipWith;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/index.js
var require_cjs = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/index.js"(exports2) {
    "use strict";
    var __createBinding = exports2 && exports2.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      Object.defineProperty(o, k2, { enumerable: true, get: function() {
        return m[k];
      } });
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports2 && exports2.__exportStar || function(m, exports3) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports3, p)) __createBinding(exports3, m, p);
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.interval = exports2.iif = exports2.generate = exports2.fromEventPattern = exports2.fromEvent = exports2.from = exports2.forkJoin = exports2.empty = exports2.defer = exports2.connectable = exports2.concat = exports2.combineLatest = exports2.bindNodeCallback = exports2.bindCallback = exports2.UnsubscriptionError = exports2.TimeoutError = exports2.SequenceError = exports2.ObjectUnsubscribedError = exports2.NotFoundError = exports2.EmptyError = exports2.ArgumentOutOfRangeError = exports2.firstValueFrom = exports2.lastValueFrom = exports2.isObservable = exports2.identity = exports2.noop = exports2.pipe = exports2.NotificationKind = exports2.Notification = exports2.Subscriber = exports2.Subscription = exports2.Scheduler = exports2.VirtualAction = exports2.VirtualTimeScheduler = exports2.animationFrameScheduler = exports2.animationFrame = exports2.queueScheduler = exports2.queue = exports2.asyncScheduler = exports2.async = exports2.asapScheduler = exports2.asap = exports2.AsyncSubject = exports2.ReplaySubject = exports2.BehaviorSubject = exports2.Subject = exports2.animationFrames = exports2.observable = exports2.ConnectableObservable = exports2.Observable = void 0;
    exports2.filter = exports2.expand = exports2.exhaustMap = exports2.exhaustAll = exports2.exhaust = exports2.every = exports2.endWith = exports2.elementAt = exports2.distinctUntilKeyChanged = exports2.distinctUntilChanged = exports2.distinct = exports2.dematerialize = exports2.delayWhen = exports2.delay = exports2.defaultIfEmpty = exports2.debounceTime = exports2.debounce = exports2.count = exports2.connect = exports2.concatWith = exports2.concatMapTo = exports2.concatMap = exports2.concatAll = exports2.combineLatestWith = exports2.combineLatestAll = exports2.combineAll = exports2.catchError = exports2.bufferWhen = exports2.bufferToggle = exports2.bufferTime = exports2.bufferCount = exports2.buffer = exports2.auditTime = exports2.audit = exports2.config = exports2.NEVER = exports2.EMPTY = exports2.scheduled = exports2.zip = exports2.using = exports2.timer = exports2.throwError = exports2.range = exports2.race = exports2.partition = exports2.pairs = exports2.onErrorResumeNext = exports2.of = exports2.never = exports2.merge = void 0;
    exports2.switchMap = exports2.switchAll = exports2.subscribeOn = exports2.startWith = exports2.skipWhile = exports2.skipUntil = exports2.skipLast = exports2.skip = exports2.single = exports2.shareReplay = exports2.share = exports2.sequenceEqual = exports2.scan = exports2.sampleTime = exports2.sample = exports2.refCount = exports2.retryWhen = exports2.retry = exports2.repeatWhen = exports2.repeat = exports2.reduce = exports2.raceWith = exports2.publishReplay = exports2.publishLast = exports2.publishBehavior = exports2.publish = exports2.pluck = exports2.pairwise = exports2.onErrorResumeNextWith = exports2.observeOn = exports2.multicast = exports2.min = exports2.mergeWith = exports2.mergeScan = exports2.mergeMapTo = exports2.mergeMap = exports2.flatMap = exports2.mergeAll = exports2.max = exports2.materialize = exports2.mapTo = exports2.map = exports2.last = exports2.isEmpty = exports2.ignoreElements = exports2.groupBy = exports2.first = exports2.findIndex = exports2.find = exports2.finalize = void 0;
    exports2.zipWith = exports2.zipAll = exports2.withLatestFrom = exports2.windowWhen = exports2.windowToggle = exports2.windowTime = exports2.windowCount = exports2.window = exports2.toArray = exports2.timestamp = exports2.timeoutWith = exports2.timeout = exports2.timeInterval = exports2.throwIfEmpty = exports2.throttleTime = exports2.throttle = exports2.tap = exports2.takeWhile = exports2.takeUntil = exports2.takeLast = exports2.take = exports2.switchScan = exports2.switchMapTo = void 0;
    var Observable_1 = require_Observable();
    Object.defineProperty(exports2, "Observable", { enumerable: true, get: function() {
      return Observable_1.Observable;
    } });
    var ConnectableObservable_1 = require_ConnectableObservable();
    Object.defineProperty(exports2, "ConnectableObservable", { enumerable: true, get: function() {
      return ConnectableObservable_1.ConnectableObservable;
    } });
    var observable_1 = require_observable();
    Object.defineProperty(exports2, "observable", { enumerable: true, get: function() {
      return observable_1.observable;
    } });
    var animationFrames_1 = require_animationFrames();
    Object.defineProperty(exports2, "animationFrames", { enumerable: true, get: function() {
      return animationFrames_1.animationFrames;
    } });
    var Subject_1 = require_Subject();
    Object.defineProperty(exports2, "Subject", { enumerable: true, get: function() {
      return Subject_1.Subject;
    } });
    var BehaviorSubject_1 = require_BehaviorSubject();
    Object.defineProperty(exports2, "BehaviorSubject", { enumerable: true, get: function() {
      return BehaviorSubject_1.BehaviorSubject;
    } });
    var ReplaySubject_1 = require_ReplaySubject();
    Object.defineProperty(exports2, "ReplaySubject", { enumerable: true, get: function() {
      return ReplaySubject_1.ReplaySubject;
    } });
    var AsyncSubject_1 = require_AsyncSubject();
    Object.defineProperty(exports2, "AsyncSubject", { enumerable: true, get: function() {
      return AsyncSubject_1.AsyncSubject;
    } });
    var asap_1 = require_asap();
    Object.defineProperty(exports2, "asap", { enumerable: true, get: function() {
      return asap_1.asap;
    } });
    Object.defineProperty(exports2, "asapScheduler", { enumerable: true, get: function() {
      return asap_1.asapScheduler;
    } });
    var async_1 = require_async();
    Object.defineProperty(exports2, "async", { enumerable: true, get: function() {
      return async_1.async;
    } });
    Object.defineProperty(exports2, "asyncScheduler", { enumerable: true, get: function() {
      return async_1.asyncScheduler;
    } });
    var queue_1 = require_queue();
    Object.defineProperty(exports2, "queue", { enumerable: true, get: function() {
      return queue_1.queue;
    } });
    Object.defineProperty(exports2, "queueScheduler", { enumerable: true, get: function() {
      return queue_1.queueScheduler;
    } });
    var animationFrame_1 = require_animationFrame();
    Object.defineProperty(exports2, "animationFrame", { enumerable: true, get: function() {
      return animationFrame_1.animationFrame;
    } });
    Object.defineProperty(exports2, "animationFrameScheduler", { enumerable: true, get: function() {
      return animationFrame_1.animationFrameScheduler;
    } });
    var VirtualTimeScheduler_1 = require_VirtualTimeScheduler();
    Object.defineProperty(exports2, "VirtualTimeScheduler", { enumerable: true, get: function() {
      return VirtualTimeScheduler_1.VirtualTimeScheduler;
    } });
    Object.defineProperty(exports2, "VirtualAction", { enumerable: true, get: function() {
      return VirtualTimeScheduler_1.VirtualAction;
    } });
    var Scheduler_1 = require_Scheduler();
    Object.defineProperty(exports2, "Scheduler", { enumerable: true, get: function() {
      return Scheduler_1.Scheduler;
    } });
    var Subscription_1 = require_Subscription();
    Object.defineProperty(exports2, "Subscription", { enumerable: true, get: function() {
      return Subscription_1.Subscription;
    } });
    var Subscriber_1 = require_Subscriber();
    Object.defineProperty(exports2, "Subscriber", { enumerable: true, get: function() {
      return Subscriber_1.Subscriber;
    } });
    var Notification_1 = require_Notification();
    Object.defineProperty(exports2, "Notification", { enumerable: true, get: function() {
      return Notification_1.Notification;
    } });
    Object.defineProperty(exports2, "NotificationKind", { enumerable: true, get: function() {
      return Notification_1.NotificationKind;
    } });
    var pipe_1 = require_pipe();
    Object.defineProperty(exports2, "pipe", { enumerable: true, get: function() {
      return pipe_1.pipe;
    } });
    var noop_1 = require_noop();
    Object.defineProperty(exports2, "noop", { enumerable: true, get: function() {
      return noop_1.noop;
    } });
    var identity_1 = require_identity();
    Object.defineProperty(exports2, "identity", { enumerable: true, get: function() {
      return identity_1.identity;
    } });
    var isObservable_1 = require_isObservable();
    Object.defineProperty(exports2, "isObservable", { enumerable: true, get: function() {
      return isObservable_1.isObservable;
    } });
    var lastValueFrom_1 = require_lastValueFrom();
    Object.defineProperty(exports2, "lastValueFrom", { enumerable: true, get: function() {
      return lastValueFrom_1.lastValueFrom;
    } });
    var firstValueFrom_1 = require_firstValueFrom();
    Object.defineProperty(exports2, "firstValueFrom", { enumerable: true, get: function() {
      return firstValueFrom_1.firstValueFrom;
    } });
    var ArgumentOutOfRangeError_1 = require_ArgumentOutOfRangeError();
    Object.defineProperty(exports2, "ArgumentOutOfRangeError", { enumerable: true, get: function() {
      return ArgumentOutOfRangeError_1.ArgumentOutOfRangeError;
    } });
    var EmptyError_1 = require_EmptyError();
    Object.defineProperty(exports2, "EmptyError", { enumerable: true, get: function() {
      return EmptyError_1.EmptyError;
    } });
    var NotFoundError_1 = require_NotFoundError();
    Object.defineProperty(exports2, "NotFoundError", { enumerable: true, get: function() {
      return NotFoundError_1.NotFoundError;
    } });
    var ObjectUnsubscribedError_1 = require_ObjectUnsubscribedError();
    Object.defineProperty(exports2, "ObjectUnsubscribedError", { enumerable: true, get: function() {
      return ObjectUnsubscribedError_1.ObjectUnsubscribedError;
    } });
    var SequenceError_1 = require_SequenceError();
    Object.defineProperty(exports2, "SequenceError", { enumerable: true, get: function() {
      return SequenceError_1.SequenceError;
    } });
    var timeout_1 = require_timeout();
    Object.defineProperty(exports2, "TimeoutError", { enumerable: true, get: function() {
      return timeout_1.TimeoutError;
    } });
    var UnsubscriptionError_1 = require_UnsubscriptionError();
    Object.defineProperty(exports2, "UnsubscriptionError", { enumerable: true, get: function() {
      return UnsubscriptionError_1.UnsubscriptionError;
    } });
    var bindCallback_1 = require_bindCallback();
    Object.defineProperty(exports2, "bindCallback", { enumerable: true, get: function() {
      return bindCallback_1.bindCallback;
    } });
    var bindNodeCallback_1 = require_bindNodeCallback();
    Object.defineProperty(exports2, "bindNodeCallback", { enumerable: true, get: function() {
      return bindNodeCallback_1.bindNodeCallback;
    } });
    var combineLatest_1 = require_combineLatest();
    Object.defineProperty(exports2, "combineLatest", { enumerable: true, get: function() {
      return combineLatest_1.combineLatest;
    } });
    var concat_1 = require_concat();
    Object.defineProperty(exports2, "concat", { enumerable: true, get: function() {
      return concat_1.concat;
    } });
    var connectable_1 = require_connectable();
    Object.defineProperty(exports2, "connectable", { enumerable: true, get: function() {
      return connectable_1.connectable;
    } });
    var defer_1 = require_defer();
    Object.defineProperty(exports2, "defer", { enumerable: true, get: function() {
      return defer_1.defer;
    } });
    var empty_1 = require_empty();
    Object.defineProperty(exports2, "empty", { enumerable: true, get: function() {
      return empty_1.empty;
    } });
    var forkJoin_1 = require_forkJoin();
    Object.defineProperty(exports2, "forkJoin", { enumerable: true, get: function() {
      return forkJoin_1.forkJoin;
    } });
    var from_1 = require_from();
    Object.defineProperty(exports2, "from", { enumerable: true, get: function() {
      return from_1.from;
    } });
    var fromEvent_1 = require_fromEvent();
    Object.defineProperty(exports2, "fromEvent", { enumerable: true, get: function() {
      return fromEvent_1.fromEvent;
    } });
    var fromEventPattern_1 = require_fromEventPattern();
    Object.defineProperty(exports2, "fromEventPattern", { enumerable: true, get: function() {
      return fromEventPattern_1.fromEventPattern;
    } });
    var generate_1 = require_generate();
    Object.defineProperty(exports2, "generate", { enumerable: true, get: function() {
      return generate_1.generate;
    } });
    var iif_1 = require_iif();
    Object.defineProperty(exports2, "iif", { enumerable: true, get: function() {
      return iif_1.iif;
    } });
    var interval_1 = require_interval();
    Object.defineProperty(exports2, "interval", { enumerable: true, get: function() {
      return interval_1.interval;
    } });
    var merge_1 = require_merge();
    Object.defineProperty(exports2, "merge", { enumerable: true, get: function() {
      return merge_1.merge;
    } });
    var never_1 = require_never();
    Object.defineProperty(exports2, "never", { enumerable: true, get: function() {
      return never_1.never;
    } });
    var of_1 = require_of();
    Object.defineProperty(exports2, "of", { enumerable: true, get: function() {
      return of_1.of;
    } });
    var onErrorResumeNext_1 = require_onErrorResumeNext();
    Object.defineProperty(exports2, "onErrorResumeNext", { enumerable: true, get: function() {
      return onErrorResumeNext_1.onErrorResumeNext;
    } });
    var pairs_1 = require_pairs();
    Object.defineProperty(exports2, "pairs", { enumerable: true, get: function() {
      return pairs_1.pairs;
    } });
    var partition_1 = require_partition();
    Object.defineProperty(exports2, "partition", { enumerable: true, get: function() {
      return partition_1.partition;
    } });
    var race_1 = require_race();
    Object.defineProperty(exports2, "race", { enumerable: true, get: function() {
      return race_1.race;
    } });
    var range_1 = require_range();
    Object.defineProperty(exports2, "range", { enumerable: true, get: function() {
      return range_1.range;
    } });
    var throwError_1 = require_throwError();
    Object.defineProperty(exports2, "throwError", { enumerable: true, get: function() {
      return throwError_1.throwError;
    } });
    var timer_1 = require_timer();
    Object.defineProperty(exports2, "timer", { enumerable: true, get: function() {
      return timer_1.timer;
    } });
    var using_1 = require_using();
    Object.defineProperty(exports2, "using", { enumerable: true, get: function() {
      return using_1.using;
    } });
    var zip_1 = require_zip();
    Object.defineProperty(exports2, "zip", { enumerable: true, get: function() {
      return zip_1.zip;
    } });
    var scheduled_1 = require_scheduled();
    Object.defineProperty(exports2, "scheduled", { enumerable: true, get: function() {
      return scheduled_1.scheduled;
    } });
    var empty_2 = require_empty();
    Object.defineProperty(exports2, "EMPTY", { enumerable: true, get: function() {
      return empty_2.EMPTY;
    } });
    var never_2 = require_never();
    Object.defineProperty(exports2, "NEVER", { enumerable: true, get: function() {
      return never_2.NEVER;
    } });
    __exportStar(require_types(), exports2);
    var config_1 = require_config();
    Object.defineProperty(exports2, "config", { enumerable: true, get: function() {
      return config_1.config;
    } });
    var audit_1 = require_audit();
    Object.defineProperty(exports2, "audit", { enumerable: true, get: function() {
      return audit_1.audit;
    } });
    var auditTime_1 = require_auditTime();
    Object.defineProperty(exports2, "auditTime", { enumerable: true, get: function() {
      return auditTime_1.auditTime;
    } });
    var buffer_1 = require_buffer();
    Object.defineProperty(exports2, "buffer", { enumerable: true, get: function() {
      return buffer_1.buffer;
    } });
    var bufferCount_1 = require_bufferCount();
    Object.defineProperty(exports2, "bufferCount", { enumerable: true, get: function() {
      return bufferCount_1.bufferCount;
    } });
    var bufferTime_1 = require_bufferTime();
    Object.defineProperty(exports2, "bufferTime", { enumerable: true, get: function() {
      return bufferTime_1.bufferTime;
    } });
    var bufferToggle_1 = require_bufferToggle();
    Object.defineProperty(exports2, "bufferToggle", { enumerable: true, get: function() {
      return bufferToggle_1.bufferToggle;
    } });
    var bufferWhen_1 = require_bufferWhen();
    Object.defineProperty(exports2, "bufferWhen", { enumerable: true, get: function() {
      return bufferWhen_1.bufferWhen;
    } });
    var catchError_1 = require_catchError();
    Object.defineProperty(exports2, "catchError", { enumerable: true, get: function() {
      return catchError_1.catchError;
    } });
    var combineAll_1 = require_combineAll();
    Object.defineProperty(exports2, "combineAll", { enumerable: true, get: function() {
      return combineAll_1.combineAll;
    } });
    var combineLatestAll_1 = require_combineLatestAll();
    Object.defineProperty(exports2, "combineLatestAll", { enumerable: true, get: function() {
      return combineLatestAll_1.combineLatestAll;
    } });
    var combineLatestWith_1 = require_combineLatestWith();
    Object.defineProperty(exports2, "combineLatestWith", { enumerable: true, get: function() {
      return combineLatestWith_1.combineLatestWith;
    } });
    var concatAll_1 = require_concatAll();
    Object.defineProperty(exports2, "concatAll", { enumerable: true, get: function() {
      return concatAll_1.concatAll;
    } });
    var concatMap_1 = require_concatMap();
    Object.defineProperty(exports2, "concatMap", { enumerable: true, get: function() {
      return concatMap_1.concatMap;
    } });
    var concatMapTo_1 = require_concatMapTo();
    Object.defineProperty(exports2, "concatMapTo", { enumerable: true, get: function() {
      return concatMapTo_1.concatMapTo;
    } });
    var concatWith_1 = require_concatWith();
    Object.defineProperty(exports2, "concatWith", { enumerable: true, get: function() {
      return concatWith_1.concatWith;
    } });
    var connect_1 = require_connect();
    Object.defineProperty(exports2, "connect", { enumerable: true, get: function() {
      return connect_1.connect;
    } });
    var count_1 = require_count();
    Object.defineProperty(exports2, "count", { enumerable: true, get: function() {
      return count_1.count;
    } });
    var debounce_1 = require_debounce();
    Object.defineProperty(exports2, "debounce", { enumerable: true, get: function() {
      return debounce_1.debounce;
    } });
    var debounceTime_1 = require_debounceTime();
    Object.defineProperty(exports2, "debounceTime", { enumerable: true, get: function() {
      return debounceTime_1.debounceTime;
    } });
    var defaultIfEmpty_1 = require_defaultIfEmpty();
    Object.defineProperty(exports2, "defaultIfEmpty", { enumerable: true, get: function() {
      return defaultIfEmpty_1.defaultIfEmpty;
    } });
    var delay_1 = require_delay();
    Object.defineProperty(exports2, "delay", { enumerable: true, get: function() {
      return delay_1.delay;
    } });
    var delayWhen_1 = require_delayWhen();
    Object.defineProperty(exports2, "delayWhen", { enumerable: true, get: function() {
      return delayWhen_1.delayWhen;
    } });
    var dematerialize_1 = require_dematerialize();
    Object.defineProperty(exports2, "dematerialize", { enumerable: true, get: function() {
      return dematerialize_1.dematerialize;
    } });
    var distinct_1 = require_distinct();
    Object.defineProperty(exports2, "distinct", { enumerable: true, get: function() {
      return distinct_1.distinct;
    } });
    var distinctUntilChanged_1 = require_distinctUntilChanged();
    Object.defineProperty(exports2, "distinctUntilChanged", { enumerable: true, get: function() {
      return distinctUntilChanged_1.distinctUntilChanged;
    } });
    var distinctUntilKeyChanged_1 = require_distinctUntilKeyChanged();
    Object.defineProperty(exports2, "distinctUntilKeyChanged", { enumerable: true, get: function() {
      return distinctUntilKeyChanged_1.distinctUntilKeyChanged;
    } });
    var elementAt_1 = require_elementAt();
    Object.defineProperty(exports2, "elementAt", { enumerable: true, get: function() {
      return elementAt_1.elementAt;
    } });
    var endWith_1 = require_endWith();
    Object.defineProperty(exports2, "endWith", { enumerable: true, get: function() {
      return endWith_1.endWith;
    } });
    var every_1 = require_every();
    Object.defineProperty(exports2, "every", { enumerable: true, get: function() {
      return every_1.every;
    } });
    var exhaust_1 = require_exhaust();
    Object.defineProperty(exports2, "exhaust", { enumerable: true, get: function() {
      return exhaust_1.exhaust;
    } });
    var exhaustAll_1 = require_exhaustAll();
    Object.defineProperty(exports2, "exhaustAll", { enumerable: true, get: function() {
      return exhaustAll_1.exhaustAll;
    } });
    var exhaustMap_1 = require_exhaustMap();
    Object.defineProperty(exports2, "exhaustMap", { enumerable: true, get: function() {
      return exhaustMap_1.exhaustMap;
    } });
    var expand_1 = require_expand();
    Object.defineProperty(exports2, "expand", { enumerable: true, get: function() {
      return expand_1.expand;
    } });
    var filter_1 = require_filter();
    Object.defineProperty(exports2, "filter", { enumerable: true, get: function() {
      return filter_1.filter;
    } });
    var finalize_1 = require_finalize();
    Object.defineProperty(exports2, "finalize", { enumerable: true, get: function() {
      return finalize_1.finalize;
    } });
    var find_1 = require_find();
    Object.defineProperty(exports2, "find", { enumerable: true, get: function() {
      return find_1.find;
    } });
    var findIndex_1 = require_findIndex();
    Object.defineProperty(exports2, "findIndex", { enumerable: true, get: function() {
      return findIndex_1.findIndex;
    } });
    var first_1 = require_first();
    Object.defineProperty(exports2, "first", { enumerable: true, get: function() {
      return first_1.first;
    } });
    var groupBy_1 = require_groupBy();
    Object.defineProperty(exports2, "groupBy", { enumerable: true, get: function() {
      return groupBy_1.groupBy;
    } });
    var ignoreElements_1 = require_ignoreElements();
    Object.defineProperty(exports2, "ignoreElements", { enumerable: true, get: function() {
      return ignoreElements_1.ignoreElements;
    } });
    var isEmpty_1 = require_isEmpty();
    Object.defineProperty(exports2, "isEmpty", { enumerable: true, get: function() {
      return isEmpty_1.isEmpty;
    } });
    var last_1 = require_last();
    Object.defineProperty(exports2, "last", { enumerable: true, get: function() {
      return last_1.last;
    } });
    var map_1 = require_map();
    Object.defineProperty(exports2, "map", { enumerable: true, get: function() {
      return map_1.map;
    } });
    var mapTo_1 = require_mapTo();
    Object.defineProperty(exports2, "mapTo", { enumerable: true, get: function() {
      return mapTo_1.mapTo;
    } });
    var materialize_1 = require_materialize();
    Object.defineProperty(exports2, "materialize", { enumerable: true, get: function() {
      return materialize_1.materialize;
    } });
    var max_1 = require_max();
    Object.defineProperty(exports2, "max", { enumerable: true, get: function() {
      return max_1.max;
    } });
    var mergeAll_1 = require_mergeAll();
    Object.defineProperty(exports2, "mergeAll", { enumerable: true, get: function() {
      return mergeAll_1.mergeAll;
    } });
    var flatMap_1 = require_flatMap();
    Object.defineProperty(exports2, "flatMap", { enumerable: true, get: function() {
      return flatMap_1.flatMap;
    } });
    var mergeMap_1 = require_mergeMap();
    Object.defineProperty(exports2, "mergeMap", { enumerable: true, get: function() {
      return mergeMap_1.mergeMap;
    } });
    var mergeMapTo_1 = require_mergeMapTo();
    Object.defineProperty(exports2, "mergeMapTo", { enumerable: true, get: function() {
      return mergeMapTo_1.mergeMapTo;
    } });
    var mergeScan_1 = require_mergeScan();
    Object.defineProperty(exports2, "mergeScan", { enumerable: true, get: function() {
      return mergeScan_1.mergeScan;
    } });
    var mergeWith_1 = require_mergeWith();
    Object.defineProperty(exports2, "mergeWith", { enumerable: true, get: function() {
      return mergeWith_1.mergeWith;
    } });
    var min_1 = require_min();
    Object.defineProperty(exports2, "min", { enumerable: true, get: function() {
      return min_1.min;
    } });
    var multicast_1 = require_multicast();
    Object.defineProperty(exports2, "multicast", { enumerable: true, get: function() {
      return multicast_1.multicast;
    } });
    var observeOn_1 = require_observeOn();
    Object.defineProperty(exports2, "observeOn", { enumerable: true, get: function() {
      return observeOn_1.observeOn;
    } });
    var onErrorResumeNextWith_1 = require_onErrorResumeNextWith();
    Object.defineProperty(exports2, "onErrorResumeNextWith", { enumerable: true, get: function() {
      return onErrorResumeNextWith_1.onErrorResumeNextWith;
    } });
    var pairwise_1 = require_pairwise();
    Object.defineProperty(exports2, "pairwise", { enumerable: true, get: function() {
      return pairwise_1.pairwise;
    } });
    var pluck_1 = require_pluck();
    Object.defineProperty(exports2, "pluck", { enumerable: true, get: function() {
      return pluck_1.pluck;
    } });
    var publish_1 = require_publish();
    Object.defineProperty(exports2, "publish", { enumerable: true, get: function() {
      return publish_1.publish;
    } });
    var publishBehavior_1 = require_publishBehavior();
    Object.defineProperty(exports2, "publishBehavior", { enumerable: true, get: function() {
      return publishBehavior_1.publishBehavior;
    } });
    var publishLast_1 = require_publishLast();
    Object.defineProperty(exports2, "publishLast", { enumerable: true, get: function() {
      return publishLast_1.publishLast;
    } });
    var publishReplay_1 = require_publishReplay();
    Object.defineProperty(exports2, "publishReplay", { enumerable: true, get: function() {
      return publishReplay_1.publishReplay;
    } });
    var raceWith_1 = require_raceWith();
    Object.defineProperty(exports2, "raceWith", { enumerable: true, get: function() {
      return raceWith_1.raceWith;
    } });
    var reduce_1 = require_reduce();
    Object.defineProperty(exports2, "reduce", { enumerable: true, get: function() {
      return reduce_1.reduce;
    } });
    var repeat_1 = require_repeat();
    Object.defineProperty(exports2, "repeat", { enumerable: true, get: function() {
      return repeat_1.repeat;
    } });
    var repeatWhen_1 = require_repeatWhen();
    Object.defineProperty(exports2, "repeatWhen", { enumerable: true, get: function() {
      return repeatWhen_1.repeatWhen;
    } });
    var retry_1 = require_retry();
    Object.defineProperty(exports2, "retry", { enumerable: true, get: function() {
      return retry_1.retry;
    } });
    var retryWhen_1 = require_retryWhen();
    Object.defineProperty(exports2, "retryWhen", { enumerable: true, get: function() {
      return retryWhen_1.retryWhen;
    } });
    var refCount_1 = require_refCount();
    Object.defineProperty(exports2, "refCount", { enumerable: true, get: function() {
      return refCount_1.refCount;
    } });
    var sample_1 = require_sample();
    Object.defineProperty(exports2, "sample", { enumerable: true, get: function() {
      return sample_1.sample;
    } });
    var sampleTime_1 = require_sampleTime();
    Object.defineProperty(exports2, "sampleTime", { enumerable: true, get: function() {
      return sampleTime_1.sampleTime;
    } });
    var scan_1 = require_scan();
    Object.defineProperty(exports2, "scan", { enumerable: true, get: function() {
      return scan_1.scan;
    } });
    var sequenceEqual_1 = require_sequenceEqual();
    Object.defineProperty(exports2, "sequenceEqual", { enumerable: true, get: function() {
      return sequenceEqual_1.sequenceEqual;
    } });
    var share_1 = require_share();
    Object.defineProperty(exports2, "share", { enumerable: true, get: function() {
      return share_1.share;
    } });
    var shareReplay_1 = require_shareReplay();
    Object.defineProperty(exports2, "shareReplay", { enumerable: true, get: function() {
      return shareReplay_1.shareReplay;
    } });
    var single_1 = require_single();
    Object.defineProperty(exports2, "single", { enumerable: true, get: function() {
      return single_1.single;
    } });
    var skip_1 = require_skip();
    Object.defineProperty(exports2, "skip", { enumerable: true, get: function() {
      return skip_1.skip;
    } });
    var skipLast_1 = require_skipLast();
    Object.defineProperty(exports2, "skipLast", { enumerable: true, get: function() {
      return skipLast_1.skipLast;
    } });
    var skipUntil_1 = require_skipUntil();
    Object.defineProperty(exports2, "skipUntil", { enumerable: true, get: function() {
      return skipUntil_1.skipUntil;
    } });
    var skipWhile_1 = require_skipWhile();
    Object.defineProperty(exports2, "skipWhile", { enumerable: true, get: function() {
      return skipWhile_1.skipWhile;
    } });
    var startWith_1 = require_startWith();
    Object.defineProperty(exports2, "startWith", { enumerable: true, get: function() {
      return startWith_1.startWith;
    } });
    var subscribeOn_1 = require_subscribeOn();
    Object.defineProperty(exports2, "subscribeOn", { enumerable: true, get: function() {
      return subscribeOn_1.subscribeOn;
    } });
    var switchAll_1 = require_switchAll();
    Object.defineProperty(exports2, "switchAll", { enumerable: true, get: function() {
      return switchAll_1.switchAll;
    } });
    var switchMap_1 = require_switchMap();
    Object.defineProperty(exports2, "switchMap", { enumerable: true, get: function() {
      return switchMap_1.switchMap;
    } });
    var switchMapTo_1 = require_switchMapTo();
    Object.defineProperty(exports2, "switchMapTo", { enumerable: true, get: function() {
      return switchMapTo_1.switchMapTo;
    } });
    var switchScan_1 = require_switchScan();
    Object.defineProperty(exports2, "switchScan", { enumerable: true, get: function() {
      return switchScan_1.switchScan;
    } });
    var take_1 = require_take();
    Object.defineProperty(exports2, "take", { enumerable: true, get: function() {
      return take_1.take;
    } });
    var takeLast_1 = require_takeLast();
    Object.defineProperty(exports2, "takeLast", { enumerable: true, get: function() {
      return takeLast_1.takeLast;
    } });
    var takeUntil_1 = require_takeUntil();
    Object.defineProperty(exports2, "takeUntil", { enumerable: true, get: function() {
      return takeUntil_1.takeUntil;
    } });
    var takeWhile_1 = require_takeWhile();
    Object.defineProperty(exports2, "takeWhile", { enumerable: true, get: function() {
      return takeWhile_1.takeWhile;
    } });
    var tap_1 = require_tap();
    Object.defineProperty(exports2, "tap", { enumerable: true, get: function() {
      return tap_1.tap;
    } });
    var throttle_1 = require_throttle();
    Object.defineProperty(exports2, "throttle", { enumerable: true, get: function() {
      return throttle_1.throttle;
    } });
    var throttleTime_1 = require_throttleTime();
    Object.defineProperty(exports2, "throttleTime", { enumerable: true, get: function() {
      return throttleTime_1.throttleTime;
    } });
    var throwIfEmpty_1 = require_throwIfEmpty();
    Object.defineProperty(exports2, "throwIfEmpty", { enumerable: true, get: function() {
      return throwIfEmpty_1.throwIfEmpty;
    } });
    var timeInterval_1 = require_timeInterval();
    Object.defineProperty(exports2, "timeInterval", { enumerable: true, get: function() {
      return timeInterval_1.timeInterval;
    } });
    var timeout_2 = require_timeout();
    Object.defineProperty(exports2, "timeout", { enumerable: true, get: function() {
      return timeout_2.timeout;
    } });
    var timeoutWith_1 = require_timeoutWith();
    Object.defineProperty(exports2, "timeoutWith", { enumerable: true, get: function() {
      return timeoutWith_1.timeoutWith;
    } });
    var timestamp_1 = require_timestamp();
    Object.defineProperty(exports2, "timestamp", { enumerable: true, get: function() {
      return timestamp_1.timestamp;
    } });
    var toArray_1 = require_toArray();
    Object.defineProperty(exports2, "toArray", { enumerable: true, get: function() {
      return toArray_1.toArray;
    } });
    var window_1 = require_window();
    Object.defineProperty(exports2, "window", { enumerable: true, get: function() {
      return window_1.window;
    } });
    var windowCount_1 = require_windowCount();
    Object.defineProperty(exports2, "windowCount", { enumerable: true, get: function() {
      return windowCount_1.windowCount;
    } });
    var windowTime_1 = require_windowTime();
    Object.defineProperty(exports2, "windowTime", { enumerable: true, get: function() {
      return windowTime_1.windowTime;
    } });
    var windowToggle_1 = require_windowToggle();
    Object.defineProperty(exports2, "windowToggle", { enumerable: true, get: function() {
      return windowToggle_1.windowToggle;
    } });
    var windowWhen_1 = require_windowWhen();
    Object.defineProperty(exports2, "windowWhen", { enumerable: true, get: function() {
      return windowWhen_1.windowWhen;
    } });
    var withLatestFrom_1 = require_withLatestFrom();
    Object.defineProperty(exports2, "withLatestFrom", { enumerable: true, get: function() {
      return withLatestFrom_1.withLatestFrom;
    } });
    var zipAll_1 = require_zipAll();
    Object.defineProperty(exports2, "zipAll", { enumerable: true, get: function() {
      return zipAll_1.zipAll;
    } });
    var zipWith_1 = require_zipWith();
    Object.defineProperty(exports2, "zipWith", { enumerable: true, get: function() {
      return zipWith_1.zipWith;
    } });
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/partition.js
var require_partition2 = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/partition.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.partition = void 0;
    var not_1 = require_not();
    var filter_1 = require_filter();
    function partition(predicate, thisArg) {
      return function(source) {
        return [filter_1.filter(predicate, thisArg)(source), filter_1.filter(not_1.not(predicate, thisArg))(source)];
      };
    }
    exports2.partition = partition;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/race.js
var require_race2 = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/internal/operators/race.js"(exports2) {
    "use strict";
    var __read = exports2 && exports2.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports2 && exports2.__spreadArray || function(to, from3) {
      for (var i = 0, il = from3.length, j = to.length; i < il; i++, j++)
        to[j] = from3[i];
      return to;
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.race = void 0;
    var argsOrArgArray_1 = require_argsOrArgArray();
    var raceWith_1 = require_raceWith();
    function race() {
      var args = [];
      for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
      }
      return raceWith_1.raceWith.apply(void 0, __spreadArray([], __read(argsOrArgArray_1.argsOrArgArray(args))));
    }
    exports2.race = race;
  }
});

// ../../zzz-score/engine/node_modules/rxjs/dist/cjs/operators/index.js
var require_operators = __commonJS({
  "../../zzz-score/engine/node_modules/rxjs/dist/cjs/operators/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.mergeAll = exports2.merge = exports2.max = exports2.materialize = exports2.mapTo = exports2.map = exports2.last = exports2.isEmpty = exports2.ignoreElements = exports2.groupBy = exports2.first = exports2.findIndex = exports2.find = exports2.finalize = exports2.filter = exports2.expand = exports2.exhaustMap = exports2.exhaustAll = exports2.exhaust = exports2.every = exports2.endWith = exports2.elementAt = exports2.distinctUntilKeyChanged = exports2.distinctUntilChanged = exports2.distinct = exports2.dematerialize = exports2.delayWhen = exports2.delay = exports2.defaultIfEmpty = exports2.debounceTime = exports2.debounce = exports2.count = exports2.connect = exports2.concatWith = exports2.concatMapTo = exports2.concatMap = exports2.concatAll = exports2.concat = exports2.combineLatestWith = exports2.combineLatest = exports2.combineLatestAll = exports2.combineAll = exports2.catchError = exports2.bufferWhen = exports2.bufferToggle = exports2.bufferTime = exports2.bufferCount = exports2.buffer = exports2.auditTime = exports2.audit = void 0;
    exports2.timeInterval = exports2.throwIfEmpty = exports2.throttleTime = exports2.throttle = exports2.tap = exports2.takeWhile = exports2.takeUntil = exports2.takeLast = exports2.take = exports2.switchScan = exports2.switchMapTo = exports2.switchMap = exports2.switchAll = exports2.subscribeOn = exports2.startWith = exports2.skipWhile = exports2.skipUntil = exports2.skipLast = exports2.skip = exports2.single = exports2.shareReplay = exports2.share = exports2.sequenceEqual = exports2.scan = exports2.sampleTime = exports2.sample = exports2.refCount = exports2.retryWhen = exports2.retry = exports2.repeatWhen = exports2.repeat = exports2.reduce = exports2.raceWith = exports2.race = exports2.publishReplay = exports2.publishLast = exports2.publishBehavior = exports2.publish = exports2.pluck = exports2.partition = exports2.pairwise = exports2.onErrorResumeNext = exports2.observeOn = exports2.multicast = exports2.min = exports2.mergeWith = exports2.mergeScan = exports2.mergeMapTo = exports2.mergeMap = exports2.flatMap = void 0;
    exports2.zipWith = exports2.zipAll = exports2.zip = exports2.withLatestFrom = exports2.windowWhen = exports2.windowToggle = exports2.windowTime = exports2.windowCount = exports2.window = exports2.toArray = exports2.timestamp = exports2.timeoutWith = exports2.timeout = void 0;
    var audit_1 = require_audit();
    Object.defineProperty(exports2, "audit", { enumerable: true, get: function() {
      return audit_1.audit;
    } });
    var auditTime_1 = require_auditTime();
    Object.defineProperty(exports2, "auditTime", { enumerable: true, get: function() {
      return auditTime_1.auditTime;
    } });
    var buffer_1 = require_buffer();
    Object.defineProperty(exports2, "buffer", { enumerable: true, get: function() {
      return buffer_1.buffer;
    } });
    var bufferCount_1 = require_bufferCount();
    Object.defineProperty(exports2, "bufferCount", { enumerable: true, get: function() {
      return bufferCount_1.bufferCount;
    } });
    var bufferTime_1 = require_bufferTime();
    Object.defineProperty(exports2, "bufferTime", { enumerable: true, get: function() {
      return bufferTime_1.bufferTime;
    } });
    var bufferToggle_1 = require_bufferToggle();
    Object.defineProperty(exports2, "bufferToggle", { enumerable: true, get: function() {
      return bufferToggle_1.bufferToggle;
    } });
    var bufferWhen_1 = require_bufferWhen();
    Object.defineProperty(exports2, "bufferWhen", { enumerable: true, get: function() {
      return bufferWhen_1.bufferWhen;
    } });
    var catchError_1 = require_catchError();
    Object.defineProperty(exports2, "catchError", { enumerable: true, get: function() {
      return catchError_1.catchError;
    } });
    var combineAll_1 = require_combineAll();
    Object.defineProperty(exports2, "combineAll", { enumerable: true, get: function() {
      return combineAll_1.combineAll;
    } });
    var combineLatestAll_1 = require_combineLatestAll();
    Object.defineProperty(exports2, "combineLatestAll", { enumerable: true, get: function() {
      return combineLatestAll_1.combineLatestAll;
    } });
    var combineLatest_1 = require_combineLatest2();
    Object.defineProperty(exports2, "combineLatest", { enumerable: true, get: function() {
      return combineLatest_1.combineLatest;
    } });
    var combineLatestWith_1 = require_combineLatestWith();
    Object.defineProperty(exports2, "combineLatestWith", { enumerable: true, get: function() {
      return combineLatestWith_1.combineLatestWith;
    } });
    var concat_1 = require_concat2();
    Object.defineProperty(exports2, "concat", { enumerable: true, get: function() {
      return concat_1.concat;
    } });
    var concatAll_1 = require_concatAll();
    Object.defineProperty(exports2, "concatAll", { enumerable: true, get: function() {
      return concatAll_1.concatAll;
    } });
    var concatMap_1 = require_concatMap();
    Object.defineProperty(exports2, "concatMap", { enumerable: true, get: function() {
      return concatMap_1.concatMap;
    } });
    var concatMapTo_1 = require_concatMapTo();
    Object.defineProperty(exports2, "concatMapTo", { enumerable: true, get: function() {
      return concatMapTo_1.concatMapTo;
    } });
    var concatWith_1 = require_concatWith();
    Object.defineProperty(exports2, "concatWith", { enumerable: true, get: function() {
      return concatWith_1.concatWith;
    } });
    var connect_1 = require_connect();
    Object.defineProperty(exports2, "connect", { enumerable: true, get: function() {
      return connect_1.connect;
    } });
    var count_1 = require_count();
    Object.defineProperty(exports2, "count", { enumerable: true, get: function() {
      return count_1.count;
    } });
    var debounce_1 = require_debounce();
    Object.defineProperty(exports2, "debounce", { enumerable: true, get: function() {
      return debounce_1.debounce;
    } });
    var debounceTime_1 = require_debounceTime();
    Object.defineProperty(exports2, "debounceTime", { enumerable: true, get: function() {
      return debounceTime_1.debounceTime;
    } });
    var defaultIfEmpty_1 = require_defaultIfEmpty();
    Object.defineProperty(exports2, "defaultIfEmpty", { enumerable: true, get: function() {
      return defaultIfEmpty_1.defaultIfEmpty;
    } });
    var delay_1 = require_delay();
    Object.defineProperty(exports2, "delay", { enumerable: true, get: function() {
      return delay_1.delay;
    } });
    var delayWhen_1 = require_delayWhen();
    Object.defineProperty(exports2, "delayWhen", { enumerable: true, get: function() {
      return delayWhen_1.delayWhen;
    } });
    var dematerialize_1 = require_dematerialize();
    Object.defineProperty(exports2, "dematerialize", { enumerable: true, get: function() {
      return dematerialize_1.dematerialize;
    } });
    var distinct_1 = require_distinct();
    Object.defineProperty(exports2, "distinct", { enumerable: true, get: function() {
      return distinct_1.distinct;
    } });
    var distinctUntilChanged_1 = require_distinctUntilChanged();
    Object.defineProperty(exports2, "distinctUntilChanged", { enumerable: true, get: function() {
      return distinctUntilChanged_1.distinctUntilChanged;
    } });
    var distinctUntilKeyChanged_1 = require_distinctUntilKeyChanged();
    Object.defineProperty(exports2, "distinctUntilKeyChanged", { enumerable: true, get: function() {
      return distinctUntilKeyChanged_1.distinctUntilKeyChanged;
    } });
    var elementAt_1 = require_elementAt();
    Object.defineProperty(exports2, "elementAt", { enumerable: true, get: function() {
      return elementAt_1.elementAt;
    } });
    var endWith_1 = require_endWith();
    Object.defineProperty(exports2, "endWith", { enumerable: true, get: function() {
      return endWith_1.endWith;
    } });
    var every_1 = require_every();
    Object.defineProperty(exports2, "every", { enumerable: true, get: function() {
      return every_1.every;
    } });
    var exhaust_1 = require_exhaust();
    Object.defineProperty(exports2, "exhaust", { enumerable: true, get: function() {
      return exhaust_1.exhaust;
    } });
    var exhaustAll_1 = require_exhaustAll();
    Object.defineProperty(exports2, "exhaustAll", { enumerable: true, get: function() {
      return exhaustAll_1.exhaustAll;
    } });
    var exhaustMap_1 = require_exhaustMap();
    Object.defineProperty(exports2, "exhaustMap", { enumerable: true, get: function() {
      return exhaustMap_1.exhaustMap;
    } });
    var expand_1 = require_expand();
    Object.defineProperty(exports2, "expand", { enumerable: true, get: function() {
      return expand_1.expand;
    } });
    var filter_1 = require_filter();
    Object.defineProperty(exports2, "filter", { enumerable: true, get: function() {
      return filter_1.filter;
    } });
    var finalize_1 = require_finalize();
    Object.defineProperty(exports2, "finalize", { enumerable: true, get: function() {
      return finalize_1.finalize;
    } });
    var find_1 = require_find();
    Object.defineProperty(exports2, "find", { enumerable: true, get: function() {
      return find_1.find;
    } });
    var findIndex_1 = require_findIndex();
    Object.defineProperty(exports2, "findIndex", { enumerable: true, get: function() {
      return findIndex_1.findIndex;
    } });
    var first_1 = require_first();
    Object.defineProperty(exports2, "first", { enumerable: true, get: function() {
      return first_1.first;
    } });
    var groupBy_1 = require_groupBy();
    Object.defineProperty(exports2, "groupBy", { enumerable: true, get: function() {
      return groupBy_1.groupBy;
    } });
    var ignoreElements_1 = require_ignoreElements();
    Object.defineProperty(exports2, "ignoreElements", { enumerable: true, get: function() {
      return ignoreElements_1.ignoreElements;
    } });
    var isEmpty_1 = require_isEmpty();
    Object.defineProperty(exports2, "isEmpty", { enumerable: true, get: function() {
      return isEmpty_1.isEmpty;
    } });
    var last_1 = require_last();
    Object.defineProperty(exports2, "last", { enumerable: true, get: function() {
      return last_1.last;
    } });
    var map_1 = require_map();
    Object.defineProperty(exports2, "map", { enumerable: true, get: function() {
      return map_1.map;
    } });
    var mapTo_1 = require_mapTo();
    Object.defineProperty(exports2, "mapTo", { enumerable: true, get: function() {
      return mapTo_1.mapTo;
    } });
    var materialize_1 = require_materialize();
    Object.defineProperty(exports2, "materialize", { enumerable: true, get: function() {
      return materialize_1.materialize;
    } });
    var max_1 = require_max();
    Object.defineProperty(exports2, "max", { enumerable: true, get: function() {
      return max_1.max;
    } });
    var merge_1 = require_merge2();
    Object.defineProperty(exports2, "merge", { enumerable: true, get: function() {
      return merge_1.merge;
    } });
    var mergeAll_1 = require_mergeAll();
    Object.defineProperty(exports2, "mergeAll", { enumerable: true, get: function() {
      return mergeAll_1.mergeAll;
    } });
    var flatMap_1 = require_flatMap();
    Object.defineProperty(exports2, "flatMap", { enumerable: true, get: function() {
      return flatMap_1.flatMap;
    } });
    var mergeMap_1 = require_mergeMap();
    Object.defineProperty(exports2, "mergeMap", { enumerable: true, get: function() {
      return mergeMap_1.mergeMap;
    } });
    var mergeMapTo_1 = require_mergeMapTo();
    Object.defineProperty(exports2, "mergeMapTo", { enumerable: true, get: function() {
      return mergeMapTo_1.mergeMapTo;
    } });
    var mergeScan_1 = require_mergeScan();
    Object.defineProperty(exports2, "mergeScan", { enumerable: true, get: function() {
      return mergeScan_1.mergeScan;
    } });
    var mergeWith_1 = require_mergeWith();
    Object.defineProperty(exports2, "mergeWith", { enumerable: true, get: function() {
      return mergeWith_1.mergeWith;
    } });
    var min_1 = require_min();
    Object.defineProperty(exports2, "min", { enumerable: true, get: function() {
      return min_1.min;
    } });
    var multicast_1 = require_multicast();
    Object.defineProperty(exports2, "multicast", { enumerable: true, get: function() {
      return multicast_1.multicast;
    } });
    var observeOn_1 = require_observeOn();
    Object.defineProperty(exports2, "observeOn", { enumerable: true, get: function() {
      return observeOn_1.observeOn;
    } });
    var onErrorResumeNextWith_1 = require_onErrorResumeNextWith();
    Object.defineProperty(exports2, "onErrorResumeNext", { enumerable: true, get: function() {
      return onErrorResumeNextWith_1.onErrorResumeNext;
    } });
    var pairwise_1 = require_pairwise();
    Object.defineProperty(exports2, "pairwise", { enumerable: true, get: function() {
      return pairwise_1.pairwise;
    } });
    var partition_1 = require_partition2();
    Object.defineProperty(exports2, "partition", { enumerable: true, get: function() {
      return partition_1.partition;
    } });
    var pluck_1 = require_pluck();
    Object.defineProperty(exports2, "pluck", { enumerable: true, get: function() {
      return pluck_1.pluck;
    } });
    var publish_1 = require_publish();
    Object.defineProperty(exports2, "publish", { enumerable: true, get: function() {
      return publish_1.publish;
    } });
    var publishBehavior_1 = require_publishBehavior();
    Object.defineProperty(exports2, "publishBehavior", { enumerable: true, get: function() {
      return publishBehavior_1.publishBehavior;
    } });
    var publishLast_1 = require_publishLast();
    Object.defineProperty(exports2, "publishLast", { enumerable: true, get: function() {
      return publishLast_1.publishLast;
    } });
    var publishReplay_1 = require_publishReplay();
    Object.defineProperty(exports2, "publishReplay", { enumerable: true, get: function() {
      return publishReplay_1.publishReplay;
    } });
    var race_1 = require_race2();
    Object.defineProperty(exports2, "race", { enumerable: true, get: function() {
      return race_1.race;
    } });
    var raceWith_1 = require_raceWith();
    Object.defineProperty(exports2, "raceWith", { enumerable: true, get: function() {
      return raceWith_1.raceWith;
    } });
    var reduce_1 = require_reduce();
    Object.defineProperty(exports2, "reduce", { enumerable: true, get: function() {
      return reduce_1.reduce;
    } });
    var repeat_1 = require_repeat();
    Object.defineProperty(exports2, "repeat", { enumerable: true, get: function() {
      return repeat_1.repeat;
    } });
    var repeatWhen_1 = require_repeatWhen();
    Object.defineProperty(exports2, "repeatWhen", { enumerable: true, get: function() {
      return repeatWhen_1.repeatWhen;
    } });
    var retry_1 = require_retry();
    Object.defineProperty(exports2, "retry", { enumerable: true, get: function() {
      return retry_1.retry;
    } });
    var retryWhen_1 = require_retryWhen();
    Object.defineProperty(exports2, "retryWhen", { enumerable: true, get: function() {
      return retryWhen_1.retryWhen;
    } });
    var refCount_1 = require_refCount();
    Object.defineProperty(exports2, "refCount", { enumerable: true, get: function() {
      return refCount_1.refCount;
    } });
    var sample_1 = require_sample();
    Object.defineProperty(exports2, "sample", { enumerable: true, get: function() {
      return sample_1.sample;
    } });
    var sampleTime_1 = require_sampleTime();
    Object.defineProperty(exports2, "sampleTime", { enumerable: true, get: function() {
      return sampleTime_1.sampleTime;
    } });
    var scan_1 = require_scan();
    Object.defineProperty(exports2, "scan", { enumerable: true, get: function() {
      return scan_1.scan;
    } });
    var sequenceEqual_1 = require_sequenceEqual();
    Object.defineProperty(exports2, "sequenceEqual", { enumerable: true, get: function() {
      return sequenceEqual_1.sequenceEqual;
    } });
    var share_1 = require_share();
    Object.defineProperty(exports2, "share", { enumerable: true, get: function() {
      return share_1.share;
    } });
    var shareReplay_1 = require_shareReplay();
    Object.defineProperty(exports2, "shareReplay", { enumerable: true, get: function() {
      return shareReplay_1.shareReplay;
    } });
    var single_1 = require_single();
    Object.defineProperty(exports2, "single", { enumerable: true, get: function() {
      return single_1.single;
    } });
    var skip_1 = require_skip();
    Object.defineProperty(exports2, "skip", { enumerable: true, get: function() {
      return skip_1.skip;
    } });
    var skipLast_1 = require_skipLast();
    Object.defineProperty(exports2, "skipLast", { enumerable: true, get: function() {
      return skipLast_1.skipLast;
    } });
    var skipUntil_1 = require_skipUntil();
    Object.defineProperty(exports2, "skipUntil", { enumerable: true, get: function() {
      return skipUntil_1.skipUntil;
    } });
    var skipWhile_1 = require_skipWhile();
    Object.defineProperty(exports2, "skipWhile", { enumerable: true, get: function() {
      return skipWhile_1.skipWhile;
    } });
    var startWith_1 = require_startWith();
    Object.defineProperty(exports2, "startWith", { enumerable: true, get: function() {
      return startWith_1.startWith;
    } });
    var subscribeOn_1 = require_subscribeOn();
    Object.defineProperty(exports2, "subscribeOn", { enumerable: true, get: function() {
      return subscribeOn_1.subscribeOn;
    } });
    var switchAll_1 = require_switchAll();
    Object.defineProperty(exports2, "switchAll", { enumerable: true, get: function() {
      return switchAll_1.switchAll;
    } });
    var switchMap_1 = require_switchMap();
    Object.defineProperty(exports2, "switchMap", { enumerable: true, get: function() {
      return switchMap_1.switchMap;
    } });
    var switchMapTo_1 = require_switchMapTo();
    Object.defineProperty(exports2, "switchMapTo", { enumerable: true, get: function() {
      return switchMapTo_1.switchMapTo;
    } });
    var switchScan_1 = require_switchScan();
    Object.defineProperty(exports2, "switchScan", { enumerable: true, get: function() {
      return switchScan_1.switchScan;
    } });
    var take_1 = require_take();
    Object.defineProperty(exports2, "take", { enumerable: true, get: function() {
      return take_1.take;
    } });
    var takeLast_1 = require_takeLast();
    Object.defineProperty(exports2, "takeLast", { enumerable: true, get: function() {
      return takeLast_1.takeLast;
    } });
    var takeUntil_1 = require_takeUntil();
    Object.defineProperty(exports2, "takeUntil", { enumerable: true, get: function() {
      return takeUntil_1.takeUntil;
    } });
    var takeWhile_1 = require_takeWhile();
    Object.defineProperty(exports2, "takeWhile", { enumerable: true, get: function() {
      return takeWhile_1.takeWhile;
    } });
    var tap_1 = require_tap();
    Object.defineProperty(exports2, "tap", { enumerable: true, get: function() {
      return tap_1.tap;
    } });
    var throttle_1 = require_throttle();
    Object.defineProperty(exports2, "throttle", { enumerable: true, get: function() {
      return throttle_1.throttle;
    } });
    var throttleTime_1 = require_throttleTime();
    Object.defineProperty(exports2, "throttleTime", { enumerable: true, get: function() {
      return throttleTime_1.throttleTime;
    } });
    var throwIfEmpty_1 = require_throwIfEmpty();
    Object.defineProperty(exports2, "throwIfEmpty", { enumerable: true, get: function() {
      return throwIfEmpty_1.throwIfEmpty;
    } });
    var timeInterval_1 = require_timeInterval();
    Object.defineProperty(exports2, "timeInterval", { enumerable: true, get: function() {
      return timeInterval_1.timeInterval;
    } });
    var timeout_1 = require_timeout();
    Object.defineProperty(exports2, "timeout", { enumerable: true, get: function() {
      return timeout_1.timeout;
    } });
    var timeoutWith_1 = require_timeoutWith();
    Object.defineProperty(exports2, "timeoutWith", { enumerable: true, get: function() {
      return timeoutWith_1.timeoutWith;
    } });
    var timestamp_1 = require_timestamp();
    Object.defineProperty(exports2, "timestamp", { enumerable: true, get: function() {
      return timestamp_1.timestamp;
    } });
    var toArray_1 = require_toArray();
    Object.defineProperty(exports2, "toArray", { enumerable: true, get: function() {
      return toArray_1.toArray;
    } });
    var window_1 = require_window();
    Object.defineProperty(exports2, "window", { enumerable: true, get: function() {
      return window_1.window;
    } });
    var windowCount_1 = require_windowCount();
    Object.defineProperty(exports2, "windowCount", { enumerable: true, get: function() {
      return windowCount_1.windowCount;
    } });
    var windowTime_1 = require_windowTime();
    Object.defineProperty(exports2, "windowTime", { enumerable: true, get: function() {
      return windowTime_1.windowTime;
    } });
    var windowToggle_1 = require_windowToggle();
    Object.defineProperty(exports2, "windowToggle", { enumerable: true, get: function() {
      return windowToggle_1.windowToggle;
    } });
    var windowWhen_1 = require_windowWhen();
    Object.defineProperty(exports2, "windowWhen", { enumerable: true, get: function() {
      return windowWhen_1.windowWhen;
    } });
    var withLatestFrom_1 = require_withLatestFrom();
    Object.defineProperty(exports2, "withLatestFrom", { enumerable: true, get: function() {
      return withLatestFrom_1.withLatestFrom;
    } });
    var zip_1 = require_zip2();
    Object.defineProperty(exports2, "zip", { enumerable: true, get: function() {
      return zip_1.zip;
    } });
    var zipAll_1 = require_zipAll();
    Object.defineProperty(exports2, "zipAll", { enumerable: true, get: function() {
      return zipAll_1.zipAll;
    } });
    var zipWith_1 = require_zipWith();
    Object.defineProperty(exports2, "zipWith", { enumerable: true, get: function() {
      return zipWith_1.zipWith;
    } });
  }
});

// src/api.ts
var api_exports = {};
__export(api_exports, {
  FIXED_MAIN: () => FIXED_MAIN,
  RANK_ORDER: () => RANK_ORDER,
  SLOTS: () => SLOTS,
  createEngine: () => createEngine
});
module.exports = __toCommonJS(api_exports);

// shims/http.ts
var import_rxjs = __toESM(require_cjs());
var loader = async () => {
  throw new Error("ZZZ engine: no data loader set");
};
function setLoader(l) {
  loader = l;
}
var HttpClient = class {
  // Each engine instance keeps its own loader, so a test-load of new data can't affect the live one.
  constructor(own) {
    this.own = own;
  }
  own;
  get(url) {
    const clean = url.split("?")[0].replace(/^\/+/, "");
    return (0, import_rxjs.from)((this.own || loader)(clean));
  }
};

// shims/db.service.ts
var DbService = class {
  agents = [];
  wengines = [];
  async getAllAgents() {
    return this.agents;
  }
  async getAllWEngines() {
    return this.wengines;
  }
};

// shims/angular-core.ts
function Injectable(_opts) {
  return (target) => target;
}

// src/services/scoring.service.ts
var import_rxjs2 = __toESM(require_cjs());

// src/constants/disc-scoring.ts
var BREAKPOINT_PENALTIES = {
  // Penalty for missing minimum breakpoint (0-100%)
  MISSING_MIN: 0.3
  // 30% penalty if below minimum
};
var ANOMALY_SCORING = {
  // Floor for the FIRST roll of a wasted (weight-0) substat. A disc's four substats are dealt
  // at random, so the initial roll is not a player choice and gets a softer floor than the
  // standard BLACK_TIER_WEIGHT (0.17). Upgrade rolls after it are choices, and still pay 0.17.
  INITIAL_FILLER: 0.4,
  // Added per upgrade roll spent on a useful-but-not-Tier-S substat (0 < weight < 1.0), e.g.
  // flat ATK or PEN. With one Tier-S option available, spreading into these is often the best
  // remaining play. Flat per roll regardless of the stat's exact weight - a known simplification
  // that slightly over-credits higher-weight (0.83) stats relative to lower-weight (0.17) ones.
  SECONDARY_INVESTMENT_BONUS: 0.7
};
var EXTERNAL_STAT_WEIGHTS = {
  WENGINE: 0.25,
  // W-Engine stats contribute at 25% weight
  MINDSCAPE: 0.25
  // Mindscape stats contribute at 25% weight
};
var BUILD_SCORE_WEIGHTS = {
  BREAKPOINT: 0.05,
  // 5% - Meeting stat breakpoints with progressive scoring
  DISC_QUALITY: 0.75,
  // 75% - Average disc rating quality (MOST IMPORTANT - increased from 60%)
  STAT_EFFICIENCY: 0.15,
  // 15% - Stat allocation efficiency (reduced from 30%)
  DAMAGE_OUTPUT: 0.05
  // 5% - Damage calculation with agent/W-Engine scoring modifiers
};
var DISC_RATING_THRESHOLDS = [
  { grade: "VH", minPoints: 134, color: "linear-gradient(135deg, #E0BBE4 0%, #957DAD 25%, #D291BC 50%, #FEC8D8 75%, #FFDFD3 100%)", description: "Void Hunter - Absolute perfection with god-roll stats or perfect balance" },
  { grade: "PHT", minPoints: 118, color: "linear-gradient(135deg, #FFD700 0%, #E5E4E2 33%, #B9F2FF 66%, #FFD700 100%)", description: "Phaethon - Exceptional disc with high-roll concentrations" },
  { grade: "SSS", minPoints: 114, color: "#FF6B9D", description: "Perfect - Outstanding disc with very good rolls" },
  { grade: "SS", minPoints: 98, color: "#FF8C42", description: "Excellent - Great disc (SS tier)" },
  { grade: "S", minPoints: 89, color: "#FFD93D", description: "Very Good - Above average disc (S tier)" },
  { grade: "A", minPoints: 77, color: "#6BCF7F", description: "Good - Decent disc (A tier)" },
  { grade: "B", minPoints: 62, color: "#4D96FF", description: "Average - Usable disc (B tier)" },
  { grade: "C", minPoints: 48, color: "#1920E6", description: "Below Average - Needs upgrading (C tier)" },
  { grade: "D", minPoints: 34, color: "#9C00DE", description: "Poor - Consider replacing (D tier)" },
  { grade: "F", minPoints: 0, color: "#6B1F00", description: "Unusable - Immediate fodder (F tier)" }
];
var BUILD_RATING_THRESHOLDS = [
  { grade: "VOID HUNTER", breakpointsMetPercentage: 91, color: "linear-gradient(135deg, #E0BBE4 0%, #957DAD 25%, #D291BC 50%, #FEC8D8 75%, #FFDFD3 100%)", description: "Void Hunter - Perfect build with absolute best-in-slot discs" },
  { grade: "PHAETHON", breakpointsMetPercentage: 88, color: "linear-gradient(135deg, #FFD700 0%, #E5E4E2 33%, #B9F2FF 66%, #FFD700 100%)", description: "Phaethon - Nearly perfect build with exceptional discs" },
  { grade: "SSS", breakpointsMetPercentage: 84, color: "#FF6B9D", description: "Perfect - God-tier build with near-perfect discs" },
  { grade: "SS", breakpointsMetPercentage: 79, color: "#FF8C42", description: "Excellent - Outstanding build with great discs" },
  { grade: "S", breakpointsMetPercentage: 73, color: "#FFD93D", description: "Very Good - Strong build with pretty good discs" },
  { grade: "A", breakpointsMetPercentage: 65, color: "#6BCF7F", description: "Good - Solid build with decent discs" },
  { grade: "B", breakpointsMetPercentage: 55, color: "#4D96FF", description: "Decent - Room for improvement" },
  { grade: "C", breakpointsMetPercentage: 43, color: "#1920E6", description: "Below Average - Missing key stats" },
  { grade: "D", breakpointsMetPercentage: 30, color: "#9C00DE", description: "Poor - Major gaps in stats" },
  { grade: "F", breakpointsMetPercentage: 0, color: "#6B1F00", description: "Unoptimized - Needs complete rework" },
  { grade: "INCOMPLETE", breakpointsMetPercentage: 0, color: "#808080", description: "Incomplete - Missing disc slots (equip all 6 discs for rating)" }
];

// src/constants/substat-rolls.ts
var SUBSTAT_ROLL_VALUES = {
  "CRIT_Rate": 2.4,
  // +2.4% per roll
  "CRIT_DMG": 4.8,
  // +4.8% per roll
  "ATK%": 3,
  // +3.0% per roll
  "HP%": 3,
  // +3.0% per roll
  "DEF%": 4.8,
  // +4.8% per roll
  "ATK": 19,
  // +19 flat ATK per roll
  "HP": 112,
  // +112 flat HP per roll
  "DEF": 15,
  // +15 flat DEF per roll (S-Rank)
  "PEN": 9,
  // +9 flat PEN per roll
  "Anomaly_Proficiency": 9,
  // +9 flat Anomaly Proficiency per roll
  "Anomaly_Mastery": 0,
  // Main stat only (Disc 6) - does not roll as substat
  "Impact": 0,
  // Main stat only (Disc 6) - does not roll as substat
  "Energy_Regen": 0,
  // Main stat only (Disc 6) - does not roll as substat
  "PEN_Ratio": 0
  // Not documented in source (main stat only?)
};
function calculateRollCount(statType, currentValue) {
  const rollValue = SUBSTAT_ROLL_VALUES[statType];
  if (!rollValue || rollValue === 0) {
    return 0;
  }
  return Math.round(currentValue / rollValue);
}

// src/constants/damage-formulas.ts
var STANDARD_ENEMY = {
  level: 90,
  baseDEF: 1e3,
  defModifier: 1,
  // No DEF buffs/debuffs
  attributeRES: 0.1,
  // 10% resistance (typical)
  allTypeRES: 0
  // No universal resistance
};
var STATUS_EFFECT_MULTIPLIERS = {
  BURN: 0.5,
  // 50% ATK per tick
  SHOCK: 1.25,
  // 125% ATK per proc
  SHATTER: 5,
  // 500% ATK (Ice/Frost)
  ASSAULT: 7.13,
  // 713% ATK (Physical)
  CORRUPTION: 0.625
  // 62.5% ATK per tick (Ether)
};
function calculateBaseDamage(skillMultiplier, scalingStat, flatBonus = 0) {
  return skillMultiplier * scalingStat + flatBonus;
}
function calculateCRITModifier(critRate, critDMG) {
  return 1 + critRate * critDMG;
}
function calculateDEFModifier(ATK, enemyDEF) {
  const effectiveDEF = Math.max(0, enemyDEF);
  if (ATK + effectiveDEF === 0) return 0;
  return ATK / (ATK + effectiveDEF);
}
function calculateEffectiveDEF(baseDEF, defShred, penRatio, flatPEN = 0) {
  const effectiveDEF = baseDEF * (1 - defShred) * (1 - penRatio) - flatPEN;
  return Math.max(0, effectiveDEF);
}
function calculateRESModifier(attributeRES, allTypeRES, resReduction, resPEN) {
  return 1 - (attributeRES + allTypeRES - resReduction - resPEN);
}
function calculateDMGModifier(dmgBonuses) {
  const totalBonus = dmgBonuses.reduce((sum, bonus) => sum + bonus, 0);
  return 1 + totalBonus;
}
function calculateFinalDamage(baseDMG, critMod, defMod, resMod, dmgMod, stunMod = 1, dmgTaken = 1) {
  return baseDMG * dmgMod * critMod * resMod * defMod * stunMod * dmgTaken;
}
function estimateDamage(stats, skillMultiplier = 2.5, dmgBonuses = [], defShred = 0, resShred = 0, enemyDEF = STANDARD_ENEMY.baseDEF, enemyRES = STANDARD_ENEMY.attributeRES) {
  const baseDMG = calculateBaseDamage(skillMultiplier, stats.ATK);
  const critMod = calculateCRITModifier(stats.critRate, stats.critDMG);
  const effectiveDEF = calculateEffectiveDEF(
    enemyDEF,
    defShred,
    stats.penRatio || 0,
    stats.flatPEN || 0
  );
  const defMod = calculateDEFModifier(stats.ATK, effectiveDEF);
  const resMod = calculateRESModifier(
    enemyRES,
    0,
    // No all-type RES
    resShred,
    // RES reduction from debuffs
    0
    // No RES PEN
  );
  const dmgMod = calculateDMGModifier(dmgBonuses);
  return calculateFinalDamage(baseDMG, critMod, defMod, resMod, dmgMod);
}
function calculateStatusDamage(statusType, ATK, dmgBonuses = [], resShred = 0, enemyRES = STANDARD_ENEMY.attributeRES) {
  const baseDMG = ATK * STATUS_EFFECT_MULTIPLIERS[statusType];
  const dmgMod = calculateDMGModifier(dmgBonuses);
  const resMod = calculateRESModifier(
    enemyRES,
    0,
    // No all-type RES
    resShred,
    0
  );
  return baseDMG * dmgMod * resMod;
}
function calculateSheerForce(ATK, HP, dmgBonuses = [], resShred = 0) {
  const baseDMG = ATK * 0.3 + HP * 0.1;
  const dmgMod = calculateDMGModifier(dmgBonuses);
  const resMod = calculateRESModifier(
    STANDARD_ENEMY.attributeRES,
    STANDARD_ENEMY.allTypeRES,
    resShred,
    0
  );
  return baseDMG * dmgMod * resMod;
}
var LACERATION_MULTIPLIER = 1.5;
function calculateLacerationModifier(critRate, lacerationBonus = 0, lacerationBase = LACERATION_MULTIPLIER) {
  const multiplier = lacerationBase + lacerationBonus;
  const firstCheck = Math.min(Math.max(critRate, 0), 1);
  const secondCheck = Math.min(Math.max(critRate - 1, 0), 1);
  return 1 + firstCheck * multiplier + secondCheck * multiplier;
}
function calculateSharpDamage(DEF, skillMultiplier = 2.5, critRate = 0, dmgBonuses = [], defShred = 0, penRatio = 0, flatPEN = 0, lacerationBonus = 0, enemyDEF = STANDARD_ENEMY.baseDEF, enemyRES = STANDARD_ENEMY.attributeRES, resShred = 0, lacerationBase = LACERATION_MULTIPLIER) {
  const baseDMG = calculateBaseDamage(skillMultiplier, DEF);
  const critMod = calculateLacerationModifier(critRate, lacerationBonus, lacerationBase);
  const effectiveDEF = calculateEffectiveDEF(enemyDEF, defShred, penRatio, flatPEN);
  const defMod = calculateDEFModifier(DEF, effectiveDEF);
  const resMod = calculateRESModifier(enemyRES, STANDARD_ENEMY.allTypeRES, resShred, 0);
  const dmgMod = calculateDMGModifier(dmgBonuses);
  return calculateFinalDamage(baseDMG, critMod, defMod, resMod, dmgMod);
}
function calculateAnomalyBuildup(baseAnomaly, anomalyProficiency) {
  return baseAnomaly * (1 + anomalyProficiency);
}
function calculateDazeContribution(baseDaze, impact, enemyDazeGauge = 1) {
  const dazeApplied = baseDaze * (1 + impact / 1e3);
  return dazeApplied / enemyDazeGauge;
}

// src/constants/enemy-profiles.ts
var ENEMY_PROFILES = [
  {
    name: "Trash Mob",
    def: 700,
    res: 0.1,
    hp: 7e5,
    dazeGauge: 0.5
  },
  {
    name: "Elite",
    def: 760,
    res: 0.15,
    hp: 9e5,
    dazeGauge: 0.75
  },
  {
    name: "Boss",
    def: 955,
    res: 0.2,
    hp: 8e6,
    dazeGauge: 1
  },
  {
    name: "Miasma Boss",
    def: 955,
    res: 0.2,
    hp: 12e6,
    dazeGauge: 1
  }
];
var ENEMY_WEIGHTS = {
  "Trash Mob": 0.1,
  // 10% - Easy content, less important
  "Elite": 0.25,
  // 25% - Moderate content
  "Boss": 0.4,
  // 40% - Most important (Shiyu Defense, etc.)
  "Miasma Boss": 0.25
  // 25% - Endgame content
};

// src/constants/agent-skills.ts
var AGENT_SKILL_MULTIPLIERS = {
  // S-Rank Attack Agents (High burst damage)
  "Ellen": 3.8,
  // High burst with charged attacks and ult
  "Zhu Yuan": 3.2,
  // Follow-up attacks with CRIT focus
  "Soldier 11": 2.9,
  // Combo finishers and EX special
  "Billy": 2.6,
  // Rapid shots with CRIT multipliers
  "Corin": 3,
  // EX Special burst rotation
  "Nekomata": 2.7,
  // Split attacks with CRIT
  // S-Rank Anomaly Agents (Status damage focused)
  "Grace": 2,
  // Shock application (status > direct)
  "Jane": 2.5,
  // Assault + direct damage hybrid
  "Burnice": 2.2,
  // Burn application
  // A-Rank Anomaly Agents
  "Piper": 2.3,
  // Physical Assault
  // S-Rank Stun Agents (Impact + moderate damage)
  "Koleda": 2.4,
  // Fire Impact with decent multipliers
  "Lycaon": 2.6,
  // Ice Impact with CRIT potential
  "Qingyi": 2.5,
  // Electric Impact with fast attacks
  // A-Rank Stun Agents
  "Anby": 2.1,
  // Basic Electric Impact
  // S-Rank Support/Defense (Low damage, utility focused)
  "Rina": 1.8,
  // Electric support
  "Caesar": 2,
  // Defense with some damage
  // A-Rank Support/Defense
  "Nicole": 1.5,
  // Pure support (DEF shred)
  "Soukaku": 1.6,
  // Ice support (ATK buff)
  "Ben": 1.9,
  // Fire defense
  "Lucy": 1.7,
  // Fire support
  // Default fallback (balanced agent)
  "default": 2.5
};
function getAgentSkillMultiplier(agentName) {
  return AGENT_SKILL_MULTIPLIERS[agentName] || AGENT_SKILL_MULTIPLIERS["default"];
}
function getStatusEffectType(element) {
  switch (element.toLowerCase()) {
    case "fire":
      return "BURN";
    case "electric":
      return "SHOCK";
    case "ice":
      return "SHATTER";
    case "physical":
      return "ASSAULT";
    case "ether":
      return "CORRUPTION";
    default:
      return "SHOCK";
  }
}

// upstream-package.json
var upstream_package_default = {
  name: "zzz.optimizer",
  version: "7.1.19",
  scripts: {
    ng: "ng",
    start: "ng serve",
    thumbs: "node build-scripts/generate-agent-thumbnails.js",
    "validate:data": "node build-scripts/validate-agent-data.js",
    "slim:data": "node build-scripts/slim-agent-data.js slim",
    "restore:data": "node build-scripts/slim-agent-data.js restore",
    build: "npm run validate:data && npm run thumbs && node build-scripts/slim-agent-data.js run -- ng build",
    "build:local": "npm run validate:data && npm run thumbs && node build-scripts/slim-agent-data.js run -- ng build --configuration production --base-href ./",
    "serve:local": "node build-scripts/serve-local.js",
    "start:local": "npm run build:local && node build-scripts/serve-local.js",
    "build:ghpages": "npm run validate:data && npm run thumbs && node build-scripts/slim-agent-data.js run -- ng build --configuration=github-pages",
    "deploy:ghpages": "npm run build:ghpages && npx angular-cli-ghpages --dir=dist/zzz.optimizer/browser --no-silent",
    "deploy:cleanup": `npm run build:ghpages && node -e "require('fs').copyFileSync('dist/zzz.optimizer/browser/safety-worker.js', 'dist/zzz.optimizer/browser/ngsw-worker.js')" && npx angular-cli-ghpages --dir=dist/zzz.optimizer/browser --no-silent`,
    watch: "ng build --watch --configuration=development",
    test: "ng test"
  },
  private: true,
  dependencies: {
    "@angular/animations": "^19.2.18",
    "@angular/cdk": "^19.2.19",
    "@angular/common": "^19.2.0",
    "@angular/compiler": "^19.2.0",
    "@angular/core": "^19.2.0",
    "@angular/forms": "^19.2.0",
    "@angular/platform-browser": "^19.2.0",
    "@angular/platform-browser-dynamic": "^19.2.0",
    "@angular/router": "^19.2.0",
    "@angular/service-worker": "^19.2.0",
    "canvas-confetti": "^1.9.4",
    dexie: "^4.2.1",
    rxjs: "~7.8.0",
    tslib: "^2.3.0",
    "zone.js": "~0.15.0"
  },
  devDependencies: {
    "@angular-devkit/build-angular": "^19.2.19",
    "@angular/cli": "^19.2.19",
    "@angular/compiler-cli": "^19.2.0",
    "@tailwindcss/postcss": "^4.3.0",
    "@types/canvas-confetti": "^1.9.0",
    "@types/jasmine": "~5.1.0",
    "@types/node": "^18.18.0",
    "angular-cli-ghpages": "^3.0.2",
    "jasmine-core": "~5.6.0",
    karma: "~6.4.0",
    "karma-chrome-launcher": "~3.2.0",
    "karma-coverage": "~2.2.0",
    "karma-jasmine": "~5.1.0",
    "karma-jasmine-html-reporter": "~2.1.0",
    postcss: "^8.5.15",
    sharp: "^0.35.4",
    tailwindcss: "^4.3.0",
    typescript: "~5.7.2",
    "webpack-bundle-analyzer": "^5.2.0"
  }
};

// environments/environment.ts
var environment = {
  production: false,
  appVersion: upstream_package_default.version,
  // Cloudflare Worker URL for Enka API proxy
  enkaProxyUrl: "https://zzzoptimizer.southxpaw.workers.dev"
};

// src/utils/versioned-url.ts
function versionedUrl(url) {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${environment.appVersion}`;
}

// src/utils/disc-validation.ts
function getDiscValidationErrors(disc) {
  const errors = [];
  const substatTypes = disc.subStats.map((s) => s.type);
  const seenTypes = /* @__PURE__ */ new Set();
  const duplicates = /* @__PURE__ */ new Set();
  for (const type of substatTypes) {
    if (seenTypes.has(type)) {
      duplicates.add(type);
    }
    seenTypes.add(type);
  }
  if (duplicates.size > 0) {
    const duplicateList = Array.from(duplicates).join(", ");
    errors.push(`Duplicate substat${duplicates.size > 1 ? "s" : ""}: ${duplicateList}`);
  }
  const mainStatType = disc.mainStat.type;
  const conflictingSubstats = disc.subStats.filter((sub) => sub.type === mainStatType);
  if (conflictingSubstats.length > 0) {
    errors.push(`${formatStatType(mainStatType)} cannot be both main stat and substat`);
  }
  return errors;
}
function hasValidationErrors(disc) {
  return getDiscValidationErrors(disc).length > 0;
}
function formatStatType(statType) {
  const typeMap = {
    "HP": "HP",
    "HP%": "HP%",
    "ATK": "ATK",
    "ATK%": "ATK%",
    "DEF": "DEF",
    "DEF%": "DEF%",
    "CRIT_Rate": "CRIT Rate",
    "CRIT_DMG": "CRIT DMG",
    "Anomaly_Proficiency": "Anomaly Proficiency",
    "Anomaly_Mastery": "Anomaly Mastery",
    "PEN": "PEN",
    "PEN_Ratio": "PEN Ratio",
    "Element_DMG": "Element DMG",
    "Impact": "Impact",
    "Energy_Regen": "Energy Regen"
  };
  return typeMap[statType] || statType;
}

// src/services/scoring.service.ts
var ScoringService = class {
  // OPTIMIZATION: Use shared disc set data service
  constructor(http, skillParserService, discSetDataService) {
    this.http = http;
    this.skillParserService = skillParserService;
    this.discSetDataService = discSetDataService;
    this.loadAllData();
  }
  http;
  skillParserService;
  discSetDataService;
  agentBreakpoints = {};
  breakpointsLoaded = false;
  agentStatWeights = {};
  roleBreakpoints = {};
  // `${agentId}|${profile}`
  /** Adds or replaces a role profile of an agent; breakpoints (optional) are used only with that profile. */
  setRoleProfile(agentId, profile, contextualWeights, breakpoints) {
    const a = this.agentStatWeights[agentId] || (this.agentStatWeights[agentId] = { builds: {} });
    a.builds = { ...a.builds || {}, [profile]: { contextualWeights } };
    const k = `${agentId}|${profile}`;
    if (breakpoints) this.roleBreakpoints[k] = breakpoints;
    else delete this.roleBreakpoints[k];
  }
  setSupportProfile(agentId, contextualWeights, breakpoints) {
    this.setRoleProfile(agentId, "Support", contextualWeights, breakpoints);
  }
  removeProfile(agentId, profile) {
    const a = this.agentStatWeights[agentId];
    if (a?.builds?.[profile]) {
      const { [profile]: _gone, ...rest } = a.builds;
      a.builds = rest;
    }
    delete this.roleBreakpoints[`${agentId}|${profile}`];
  }
  isRoleProfile(buildType) {
    return !!buildType && ScoringService.ROLE_PROFILES.includes(buildType);
  }
  breakpointsFor(agentId, buildType) {
    return this.isRoleProfile(buildType) && this.roleBreakpoints[`${agentId}|${buildType}`] || this.agentBreakpoints[agentId];
  }
  mindscapeData = null;
  /**
   * Load all data needed for scoring
   */
  async loadAllData() {
    await Promise.all([
      this.loadAgentBreakpoints(),
      this.loadAgentStatWeights(),
      this.discSetDataService.loadDiscSetData(),
      // OPTIMIZATION: Use shared service
      this.loadMindscapeData(),
      this.loadSkillMultipliers()
    ]);
  }
  /**
   * Load skill multipliers for damage estimation
   */
  async loadSkillMultipliers() {
    try {
      const agentIds = Object.keys(this.agentBreakpoints);
      if (agentIds.length === 0) {
        const commonAgentIds = [
          "1011",
          "1021",
          "1031",
          "1041",
          "1081",
          "1091",
          "1101",
          "1111",
          "1121",
          "1131",
          "1141",
          "1151",
          "1161",
          "1181",
          "1191",
          "1211",
          "1241",
          "1251",
          "1281"
        ];
        await this.skillParserService.loadSkillMultipliers(commonAgentIds);
      } else {
        await this.skillParserService.loadSkillMultipliers(agentIds);
      }
    } catch (error) {
    }
  }
  /**
   * Pull the `agents` map out of a loaded data file, warning about agent entries
   * that were nested at the wrong level.
   *
   * These files are keyed by agent ID inside a single `agents` object. An entry
   * added one level too high is still valid JSON and still looks correct in an
   * editor, but is silently invisible here - the agent then scores as INCOMPLETE
   * with no breakpoints, which reads like a scoring bug rather than a data typo.
   * Roxy (1621) shipped that way. Warn loudly instead of failing quietly.
   */
  extractAgentsMap(data, fileName) {
    const agents = data?.agents || {};
    const strays = Object.keys(data || {}).filter((key) => /^\d+$/.test(key));
    if (strays.length > 0) {
      console.error(
        `[${fileName}] ${strays.length} agent entr${strays.length > 1 ? "ies are" : "y is"} at the top level of the file instead of inside "agents", so ${strays.length > 1 ? "they" : "it"} will be ignored: ${strays.join(", ")}. Move ${strays.length > 1 ? "them" : "it"} inside the "agents" object.`
      );
    }
    return agents;
  }
  /**
   * Load agent breakpoints from JSON file
   */
  async loadAgentBreakpoints() {
    try {
      const data = await (0, import_rxjs2.firstValueFrom)(
        this.http.get(versionedUrl("assets/data/agent-breakpoints.json"))
      );
      this.agentBreakpoints = this.extractAgentsMap(data, "agent-breakpoints.json");
      this.breakpointsLoaded = true;
    } catch (error) {
      console.error("Failed to load agent breakpoints:", error);
    }
  }
  /**
   * Load contextual stat weights from agent stat weights data
   */
  async loadAgentStatWeights() {
    try {
      const data = await (0, import_rxjs2.firstValueFrom)(
        this.http.get(versionedUrl("assets/data/agent-stat-weights.json"))
      );
      this.agentStatWeights = this.extractAgentsMap(data, "agent-stat-weights.json");
    } catch (error) {
      console.error("Failed to load agent stat weights:", error);
    }
  }
  // OPTIMIZATION: Removed - now using shared DiscSetDataService
  /**
   * Load mindscape stat bonuses
   */
  async loadMindscapeData() {
    try {
      this.mindscapeData = await (0, import_rxjs2.firstValueFrom)(
        this.http.get(versionedUrl("assets/data/mindscape-stats.json"))
      );
    } catch (error) {
      console.error("Failed to load mindscape data:", error);
    }
  }
  /**
   * Calculate breakpoint penalty multiplier
   * Returns a multiplier (0.0-1.0) to apply to score based on missing breakpoints
   *
   * @param currentValue - Actual stat value
   * @param breakpoint - Target breakpoint with min and optimal
   * @returns Penalty multiplier (1.0 = no penalty, 0.7 = 30% penalty)
   */
  calculateBreakpointPenalty(currentValue, breakpoint) {
    if (currentValue >= breakpoint.optimal) {
      return 1;
    }
    if (currentValue < breakpoint.min) {
      return 1 - BREAKPOINT_PENALTIES.MISSING_MIN;
    }
    return 0;
  }
  /**
   * Get aggregated stat weights for a specific agent and build type
   * Returns max weight for each stat across all disc slots
   * Public method for UI components to check which stats are valuable
   */
  getBuildStatWeights(agentId, buildType) {
    const buildStatWeights = {};
    if (!this.agentStatWeights[agentId]) {
      return buildStatWeights;
    }
    const buildData = this.agentStatWeights[agentId].builds?.[buildType];
    if (!buildData) {
      return buildStatWeights;
    }
    const standardMainStats = {
      "Drive1": ["HP", "ATK", "DEF"],
      // Fixed main stats (all variants)
      "Drive2": ["HP", "ATK", "DEF"],
      // Fixed main stats (all variants)
      "Drive3": ["HP", "ATK", "DEF"],
      // Fixed main stats (all variants)
      "Drive4": ["CRIT_Rate", "CRIT_DMG", "ATK%", "Anomaly_Proficiency", "HP%", "DEF%"],
      "Drive5": ["ATK%", "PEN_Ratio", "Element_DMG", "HP%", "DEF%"],
      "Drive6": ["Anomaly_Mastery", "Energy_Regen", "Impact", "ATK%", "HP%", "DEF%"]
    };
    Object.entries(buildData.contextualWeights || {}).forEach(([slot, slotData]) => {
      const allowedMainStats = standardMainStats[slot] || [];
      Object.entries(slotData || {}).forEach(([mainStat, mainStatData]) => {
        if (allowedMainStats.length === 0 || allowedMainStats.includes(mainStat)) {
          Object.entries(mainStatData.substatWeights || {}).forEach(([stat, weight]) => {
            buildStatWeights[stat] = Math.max(buildStatWeights[stat] || 0, weight);
          });
        }
      });
    });
    return buildStatWeights;
  }
  /**
   * Detect build type (CRIT or Anomaly) based on total stats across all 6 discs
   * This determines which weight profile to use for scoring
   * Public method so UI components can also detect build type
   */
  /**
   * Resolve which weight profile to score against.
   * A user-pinned build type wins over disc-based detection, but only if that
   * profile actually exists for the agent - a stale pin (e.g. from an imported
   * build, or a profile since removed) falls back to detection rather than
   * looking up a missing profile.
   */
  resolveBuildType(discs, agentId, preferredBuildType) {
    if (preferredBuildType && agentId) {
      const availableBuilds = this.agentStatWeights[agentId]?.builds;
      if (availableBuilds && preferredBuildType in availableBuilds) {
        return preferredBuildType;
      }
    }
    return this.detectBuildType(discs, agentId);
  }
  /**
   * Build types that have a weight profile defined for this agent.
   * Used by the UI to decide whether a build-type choice is meaningful.
   */
  getAvailableBuildTypes(agentId) {
    if (!agentId) {
      return [];
    }
    return Object.keys(this.agentStatWeights[agentId]?.builds || {});
  }
  detectBuildType(discs, agentId) {
    if (!agentId || !this.agentStatWeights[agentId]) {
      return "CRIT";
    }
    const availableBuilds = this.agentStatWeights[agentId].builds;
    if (!availableBuilds) {
      return "CRIT";
    }
    const buildTypes = Object.keys(availableBuilds).filter((t) => !ScoringService.AUX_PROFILES.includes(t));
    if (buildTypes.length === 1) {
      return buildTypes[0];
    }
    let anomalyRolls = 0;
    let critRolls = 0;
    discs.forEach((disc) => {
      if (disc.mainStat) {
        const mainStatType = disc.mainStat.type;
        if (mainStatType === "Anomaly_Mastery" || mainStatType === "Anomaly_Proficiency") {
          anomalyRolls += 10;
        } else if (mainStatType === "CRIT_Rate" || mainStatType === "CRIT_DMG") {
          critRolls += 10;
        }
      }
      disc.subStats.forEach((substat) => {
        const rolls = calculateRollCount(substat.type, substat.value);
        if (substat.type === "Anomaly_Proficiency") {
          anomalyRolls += rolls;
        } else if (substat.type === "CRIT_Rate" || substat.type === "CRIT_DMG") {
          critRolls += rolls;
        }
      });
    });
    const pick = anomalyRolls > critRolls ? "Anomaly" : "CRIT";
    return buildTypes.includes(pick) || !buildTypes.length ? pick : buildTypes[0];
  }
  /**
   * Calculate disc score based on substats and main stat
   * Uses agent-specific weights from breakpoints config
   *
   * NEW ALGORITHM (v2):
   * - Focuses on "where did rolls go" not "what substats exist"
   * - No penalty for substats with 0 rolls
   * - Simple formula: Main Stat (3pts) + Substat Rolls (rolls × weight × 3.0) + Roll Bonus (1pt)
   * - Converts 0-30 normalized scale to 0-140+ scale (multiply by 4.8)
   *
   * BACKWARD COMPATIBLE:
   * - Old agents use priorityStats: ['CRIT_Rate', 'CRIT_DMG'] (all weighted 1.0)
   * - New agents use statWeights: { 'CRIT_Rate': 1.0, 'CRIT_DMG': 0.85 }
   */
  calculateDiscScore(disc, agentId, buildType, upgradePlan) {
    const breakdown = {
      mainStatPoints: 0,
      subStatPoints: 0,
      rollBonusPoints: 0,
      godRollBonus: 0,
      allGoodBonus: 0,
      secondaryBonus: 0,
      normalized_score: 0,
      detectedBuild: null,
      totalRolls: 0,
      details: []
    };
    let statWeights = {};
    let mainStatPoints = 0;
    if (upgradePlan) {
      const priorityToWeight = {
        "Essential": 1.3,
        // Highest priority
        "Important": 1,
        // Normal priority
        "Nice": 0.7,
        // Lower priority
        "Ignore": 0.17
        // BLACK tier - wasted stat
      };
      const slotPriorities = upgradePlan.substatPriorities[disc.slot] || {};
      Object.keys(slotPriorities).forEach((stat) => {
        const priority = slotPriorities[stat];
        statWeights[stat] = priorityToWeight[priority] || 0.17;
      });
      if (disc.slot === "Drive1" || disc.slot === "Drive2" || disc.slot === "Drive3") {
        mainStatPoints = 3;
      } else {
        const slotPrefs = upgradePlan.mainStatPreferences[disc.slot];
        if (slotPrefs && slotPrefs[disc.mainStat.type]) {
          mainStatPoints = slotPrefs[disc.mainStat.type] === "Acceptable" ? 3 : 0;
        } else {
          mainStatPoints = 3;
        }
      }
      breakdown.detectedBuild = "Custom Plan";
    } else if (agentId && this.agentStatWeights[agentId]) {
      const agentData = this.agentStatWeights[agentId];
      let selectedBuildType = buildType;
      if (!selectedBuildType && agentData.builds) {
        selectedBuildType = Object.keys(agentData.builds)[0] || "CRIT";
      }
      const buildWeights = agentData.builds?.[selectedBuildType || "CRIT"];
      if (buildWeights) {
        const contextualData = buildWeights.contextualWeights?.[disc.slot]?.[disc.mainStat.type];
        if (contextualData) {
          mainStatPoints = contextualData.mainStatPoints;
          statWeights = contextualData.substatWeights;
          breakdown.detectedBuild = selectedBuildType || null;
        } else {
          mainStatPoints = disc.slot === "Drive1" || disc.slot === "Drive2" || disc.slot === "Drive3" ? 3 : 0;
          statWeights = {};
        }
      } else {
        mainStatPoints = disc.slot === "Drive1" || disc.slot === "Drive2" || disc.slot === "Drive3" ? 3 : 0;
        statWeights = {};
      }
    } else {
      mainStatPoints = 3;
      statWeights = {
        CRIT_Rate: 1,
        CRIT_DMG: 1,
        "ATK%": 1,
        "HP%": 1,
        "DEF%": 1,
        Anomaly_Proficiency: 1,
        Anomaly_Mastery: 1,
        Energy_Regen: 1,
        Impact: 1,
        PEN: 1,
        PEN_Ratio: 1
      };
    }
    breakdown.mainStatPoints = mainStatPoints;
    const isAnomalyBuild = breakdown.detectedBuild === "Anomaly";
    let substatPoints = 0;
    let totalRollCount = 0;
    let secondaryBonus = 0;
    const maxWeight = Math.max(...Object.values(statWeights).filter((w) => typeof w === "number"));
    const multiplier = maxWeight > 1.5 ? 1 : 3;
    disc.subStats.forEach((substat) => {
      const rolls = calculateRollCount(substat.type, substat.value);
      totalRollCount += rolls;
      breakdown.totalRolls += rolls;
      const statWeight = statWeights[substat.type];
      if (statWeight !== void 0 && statWeight > 0) {
        const points = rolls * statWeight * multiplier;
        substatPoints += points;
        if (isAnomalyBuild && statWeight < 1 && rolls > 1) {
          secondaryBonus += (rolls - 1) * ANOMALY_SCORING.SECONDARY_INVESTMENT_BONUS;
        }
        breakdown.subStatPoints += points;
        breakdown.details.push({
          stat: `${substat.type} (\xD7${statWeight.toFixed(2)})`,
          value: substat.value,
          points: Math.round(points * 10) / 10,
          rolls
        });
      } else {
        const BLACK_TIER_WEIGHT = multiplier === 1 ? 0.5 : 0.17;
        let points;
        if (isAnomalyBuild) {
          points = (ANOMALY_SCORING.INITIAL_FILLER + (rolls - 1) * BLACK_TIER_WEIGHT) * multiplier;
        } else {
          points = rolls * BLACK_TIER_WEIGHT * multiplier;
        }
        substatPoints += points;
        breakdown.subStatPoints += points;
        breakdown.details.push({
          stat: `${substat.type} (wasted)`,
          value: substat.value,
          points: Math.round(points * 10) / 10,
          rolls
        });
      }
    });
    if (secondaryBonus > 0) {
      breakdown.secondaryBonus = Math.round(secondaryBonus * 10) / 10;
      breakdown.details.push({
        stat: "Secondary Stat Investment (Anomaly build)",
        value: breakdown.secondaryBonus,
        points: breakdown.secondaryBonus,
        rolls: 0
      });
    }
    let godRollBonus = 0;
    let godRollStat = "";
    const tierSStatsAvailable = Object.values(statWeights).filter((w) => w >= 1).length;
    let priorityStatsOnDisc = 0;
    disc.subStats.forEach((substat) => {
      const weight = statWeights[substat.type] || 0;
      if (weight >= 1) {
        priorityStatsOnDisc++;
      }
    });
    disc.subStats.forEach((substat) => {
      const totalRolls = calculateRollCount(substat.type, substat.value);
      const upgradeRolls2 = totalRolls - 1;
      const weight = statWeights[substat.type] || 0;
      if (weight >= 1) {
        let bonus = 0;
        if (upgradeRolls2 >= 5) {
          if (tierSStatsAvailable >= 3) {
            if (priorityStatsOnDisc >= 3) {
              bonus = 15;
            }
          } else {
            bonus = 15;
          }
        } else if (upgradeRolls2 >= 4) {
          if (tierSStatsAvailable >= 3) {
            if (priorityStatsOnDisc >= 3) {
              bonus = 12;
            }
          } else {
            bonus = 12;
          }
        } else if (upgradeRolls2 >= 3 && tierSStatsAvailable === 1) {
          bonus = 9;
        }
        if (bonus > godRollBonus) {
          godRollBonus = bonus;
          godRollStat = substat.type;
        }
      }
    });
    if (godRollBonus > 0) {
      breakdown.godRollBonus = godRollBonus;
      breakdown.details.push({
        stat: `God Roll Bonus (${godRollStat})`,
        value: godRollBonus,
        points: godRollBonus,
        rolls: 0
      });
    }
    const priorityStatCount = Object.values(statWeights).filter((w) => w >= 1).length;
    let allGoodBonus = 0;
    let qualifiesForBonus = false;
    if (priorityStatCount <= 2) {
      const wastedStatCount = disc.subStats.filter((substat) => {
        const weight = statWeights[substat.type] || 0;
        return weight === 0;
      }).length;
      const hasGodRollConcentration = disc.subStats.some((substat) => {
        const totalRolls = calculateRollCount(substat.type, substat.value);
        const upgradeRolls2 = totalRolls - 1;
        const weight = statWeights[substat.type] || 0;
        return weight >= 1 && upgradeRolls2 >= 4;
      });
      const tierSStatsPresent = disc.subStats.filter((substat) => {
        const weight = statWeights[substat.type] || 0;
        return weight >= 1;
      }).length;
      const tierSUpgradeRolls = disc.subStats.reduce((sum, substat) => {
        const weight = statWeights[substat.type] || 0;
        if (weight >= 1) {
          const totalRolls = calculateRollCount(substat.type, substat.value);
          const upgradeRolls2 = totalRolls - 1;
          return sum + upgradeRolls2;
        }
        return sum;
      }, 0);
      if (hasGodRollConcentration && tierSStatsPresent >= 2 && tierSUpgradeRolls >= 4 && wastedStatCount === 2) {
        qualifiesForBonus = true;
        allGoodBonus = 5;
      } else if (tierSStatsPresent >= 2 && tierSUpgradeRolls >= 3 && wastedStatCount === 2) {
        qualifiesForBonus = true;
        allGoodBonus = 3;
      } else if (tierSStatsAvailable === 1 && tierSStatsPresent === 1 && tierSUpgradeRolls >= 2 && wastedStatCount === 2) {
        qualifiesForBonus = true;
        allGoodBonus = 2;
      } else if (wastedStatCount === 0) {
        qualifiesForBonus = true;
        allGoodBonus = 5;
      } else if (wastedStatCount === 1) {
        qualifiesForBonus = true;
        allGoodBonus = 3;
      }
    } else {
      qualifiesForBonus = disc.subStats.every((substat) => {
        const weight = statWeights[substat.type] || 0;
        return weight >= 0.17;
      });
      if (qualifiesForBonus) {
        allGoodBonus = 5;
      }
    }
    if (qualifiesForBonus) {
      breakdown.allGoodBonus = allGoodBonus;
      breakdown.details.push({
        stat: `All Good Substats Bonus (${priorityStatCount <= 2 ? "Anomaly" : "CRIT"} build)`,
        value: allGoodBonus,
        points: allGoodBonus,
        rolls: 0
      });
    }
    const upgradeRolls = totalRollCount - disc.subStats.length;
    let rollBonus = 0;
    if (upgradeRolls >= 5) {
      rollBonus = 1;
      breakdown.rollBonusPoints = rollBonus;
      breakdown.details.push({
        stat: `Upgrade Rolls Bonus (${upgradeRolls}/5+)`,
        value: upgradeRolls,
        points: rollBonus,
        rolls: totalRollCount
      });
    }
    const normalized_score = mainStatPoints + substatPoints + secondaryBonus + rollBonus + godRollBonus / 4.8 + allGoodBonus / 4.8;
    breakdown.normalized_score = Math.round(normalized_score * 10) / 10;
    const finalScore = breakdown.normalized_score * 4.8;
    const roundedScore = Math.round(finalScore * 10) / 10;
    breakdown.details.push({
      stat: "Normalized Score (0-30 scale)",
      value: breakdown.normalized_score,
      points: roundedScore,
      rolls: breakdown.totalRolls
    });
    const rating = this.getDiscRating(roundedScore);
    return {
      score: roundedScore,
      rating,
      breakdown
    };
  }
  /**
   * Get disc rating based on total points
   */
  getDiscRating(points) {
    for (const threshold of DISC_RATING_THRESHOLDS) {
      if (points >= threshold.minPoints) {
        return threshold;
      }
    }
    return DISC_RATING_THRESHOLDS[DISC_RATING_THRESHOLDS.length - 1];
  }
  /**
   * Calculate build score based on stat breakpoints
   * Compares build stats against agent-specific optimal targets
   *
   * @param agentId - Agent ID
   * @param stats - Character stats
   * @param buildType - Optional build type (CRIT, Anomaly, Support) for priority stat detection
   */
  calculateBuildScore(agentId, stats, buildType) {
    const breakpoints = this.breakpointsFor(agentId, buildType);
    if (!breakpoints) {
      return {
        score: 0,
        rating: BUILD_RATING_THRESHOLDS[BUILD_RATING_THRESHOLDS.length - 1],
        breakdown: { message: "No breakpoints defined for this agent" }
      };
    }
    const breakdown = {
      totalBreakpoints: 0,
      metBreakpoints: 0,
      statDetails: []
    };
    const statMapping = {
      hp: stats.hp,
      atk: stats.atk,
      def: stats.def,
      impact: stats.impact,
      anomalyMastery: stats.anomalyMastery,
      critRate: stats.critRate,
      critDmg: stats.critDmg,
      anomalyProficiency: stats.anomalyProficiency,
      pen: stats.pen,
      penRatio: stats.penRatio,
      energyRegen: stats.energyRegen
    };
    let totalPenaltyMultiplier = 1;
    const penaltyDetails = [];
    Object.keys(breakpoints.breakpoints).forEach((statKey) => {
      const breakpoint = breakpoints.breakpoints[statKey];
      const rawValue = statMapping[statKey] || 0;
      const isPriority = this.isPriorityStat(statKey, agentId, buildType, breakpoints);
      if (breakpoint.optimal > 0) {
        breakdown.totalBreakpoints++;
        const adjustedValue = rawValue;
        const metMin = adjustedValue >= breakpoint.min;
        const metOptimal = adjustedValue >= breakpoint.optimal;
        const penaltyMultiplier = this.calculateBreakpointPenalty(
          adjustedValue,
          breakpoint
        );
        if (penaltyMultiplier < 1 && isPriority) {
          totalPenaltyMultiplier *= penaltyMultiplier;
          penaltyDetails.push({
            stat: statKey,
            penalty: (1 - penaltyMultiplier) * 100
            // Convert to percentage
          });
        }
        let points = 0;
        if (adjustedValue >= breakpoint.optimal) {
          points = isPriority ? 1.5 : 1;
        } else if (adjustedValue >= breakpoint.min) {
          const range = breakpoint.optimal - breakpoint.min;
          const progress = range > 0 ? (adjustedValue - breakpoint.min) / range : 0;
          const scaleFactor = 0.5 + progress * 0.5;
          points = (isPriority ? 1.5 : 1) * scaleFactor;
        } else {
          if (isPriority && adjustedValue > 0) {
            const percentOfMin = Math.min(adjustedValue / breakpoint.min, 1);
            points = (isPriority ? 1.5 : 1) * 0.25 * percentOfMin;
          }
        }
        breakdown.metBreakpoints += points;
        breakdown.statDetails.push({
          stat: statKey,
          current: rawValue,
          min: breakpoint.min,
          optimal: breakpoint.optimal,
          metMin,
          metOptimal,
          isPriority
        });
      }
    });
    let breakpointsMetPercentage = breakdown.totalBreakpoints > 0 ? breakdown.metBreakpoints / breakdown.totalBreakpoints * 100 : 0;
    breakpointsMetPercentage *= totalPenaltyMultiplier;
    const rating = this.getBuildRating(breakpointsMetPercentage);
    return {
      score: Math.round(breakpointsMetPercentage * 10) / 10,
      rating,
      breakdown: {
        ...breakdown,
        penaltyMultiplier: Math.round(totalPenaltyMultiplier * 1e3) / 1e3,
        penalties: penaltyDetails
      }
    };
  }
  /**
   * Get build rating based on breakpoints met percentage
   */
  getBuildRating(percentage) {
    for (const threshold of BUILD_RATING_THRESHOLDS) {
      if (percentage >= threshold.breakpointsMetPercentage) {
        return threshold;
      }
    }
    return BUILD_RATING_THRESHOLDS[BUILD_RATING_THRESHOLDS.length - 1];
  }
  /**
   * Estimate damage output for a build
   * Returns estimated damage per hit for Attack/Crit agents,
   * status damage for Anomaly agents, Sheer Force for Rupture agents,
   * or Daze contribution for Stun agents.
   *
   * @param stats - Character stats
   * @param agentName - Name of the agent (for skill multiplier)
   * @param agentRole - Role of the agent (Attack, Anomaly, Rupture, Stun, Support, Defense)
   * @param agentElement - Element of the agent (for status effect type)
   * @param elementalDMGBonus - Elemental DMG% from discs/buffs
   * @param agentScoring - Agent's scoring buffs/debuffs from agents.json
   * @param wengineScoring - W-Engine's scoring buffs/debuffs from wengines.json
   * @param wEngineRefinement - Equipped W-Engine refinement (1-5), used to resolve
   *                            conditionals whose ratio/cap scale with Overclock
   * @param HP - Character's HP (needed for Rupture Sheer Force calculation)
   * @param DEF - Character's DEF (needed for Armorer Sharp DMG calculation)
   * @param impact - Character's Impact stat (needed for Stun daze calculation)
   * @returns Damage estimation object
   */
  estimateBuildDamage(stats, agentId, agentName, agentRole, agentElement, elementalDMGBonus = 0, agentScoring, wengineScoring, wEngineRefinement) {
    let skillMultiplier = this.skillParserService.getAgentMultiplier(agentId);
    if (!skillMultiplier || skillMultiplier === 2.5) {
      skillMultiplier = getAgentSkillMultiplier(agentName);
    }
    const dmgBonuses = elementalDMGBonus > 0 ? [elementalDMGBonus] : [];
    let defShred = 0;
    let resShred = 0;
    let damageTaken = 0;
    let dazeBonus = 0;
    let lacerationBonus = 0;
    const allScoringData = [
      { scoring: agentScoring, isWEngine: false },
      { scoring: wengineScoring, isWEngine: true }
    ].filter((entry) => Boolean(entry.scoring));
    allScoringData.forEach(({ scoring, isWEngine: isWEngineBuff }) => {
      if (!scoring) return;
      if (scoring.buffs) {
        scoring.buffs.forEach((buff) => {
          const value = parseFloat(buff.value) / 100;
          switch (buff.type) {
            case "DMGBonus":
            case "ElementDMG":
              if (buff.condition) {
                const { ratio, cap } = this.resolveConditionScaling(
                  buff.condition,
                  isWEngineBuff ? wEngineRefinement : void 0
                );
                const sourceStat = this.getConditionSourceStat(stats, buff.condition.sourceStat);
                const excess = Math.max(0, sourceStat - (buff.condition.threshold ?? 0));
                let conditionalValue = excess * ratio;
                if (cap !== void 0) {
                  conditionalValue = Math.min(conditionalValue, cap);
                }
                if (conditionalValue > 0) {
                  dmgBonuses.push(conditionalValue / 100);
                }
              } else {
                dmgBonuses.push(value);
              }
              break;
            case "SheerForceBonus":
              if (agentRole === "Rupture") {
                dmgBonuses.push(value);
              }
              break;
            case "LacerationBonus":
              if (agentRole === "Armorer") {
                lacerationBonus += value;
              }
              break;
            case "ATKBonus":
              break;
            case "CRITRateBonus":
            case "CRITDMGBonus":
              break;
          }
        });
      }
      if (scoring.debuffs) {
        scoring.debuffs.forEach((debuff) => {
          const value = parseFloat(debuff.value) / 100;
          switch (debuff.type) {
            case "DEFShred":
              defShred += value;
              break;
            case "RESShred":
              resShred += value;
              break;
            case "DamageTaken":
              damageTaken += value;
              break;
          }
        });
      }
      if (scoring.dazeBonus) {
        dazeBonus += scoring.dazeBonus;
      }
    });
    let weightedDirectDamage = 0;
    let weightedStatusDamage = 0;
    let weightedSheerForceDamage = 0;
    let weightedSharpDamage = 0;
    let weightedDazeContribution = 0;
    let damageType = "direct";
    for (const enemy of ENEMY_PROFILES) {
      const weight = ENEMY_WEIGHTS[enemy.name];
      let directDamage = 0;
      let statusDamage = 0;
      let sheerForceDamage = 0;
      let sharpDamage = 0;
      let dazeContribution = 0;
      switch (agentRole) {
        case "Armorer":
          damageType = "sharp";
          sharpDamage = calculateSharpDamage(
            stats.DEF || 0,
            skillMultiplier,
            stats.critRate / 100,
            dmgBonuses,
            defShred,
            (stats.penRatio || 0) / 100,
            stats.flatPEN || 0,
            lacerationBonus,
            enemy.def,
            enemy.res,
            resShred,
            stats.lacerationDamage !== void 0 ? stats.lacerationDamage / 100 : void 0
          );
          break;
        case "Rupture":
          damageType = "sheer_force";
          sheerForceDamage = calculateSheerForce(
            stats.ATK,
            stats.HP || 0,
            dmgBonuses
          );
          break;
        case "Anomaly":
          damageType = "status";
          const statusType = getStatusEffectType(agentElement);
          if (agentId === "1091" || agentName === "Miyabi") {
            const baseStatusDamagePerProc = calculateStatusDamage(
              statusType,
              stats.ATK,
              dmgBonuses,
              resShred,
              enemy.res
            );
            const baseAnomalyBuildup = 1;
            const anomalyProficiency = (stats.anomalyProficiency || 0) / 100;
            const buildupRate = calculateAnomalyBuildup(baseAnomalyBuildup, anomalyProficiency);
            statusDamage = baseStatusDamagePerProc * buildupRate;
            directDamage = estimateDamage(
              {
                ATK: stats.ATK,
                critRate: stats.critRate / 100,
                critDMG: stats.critDMG / 100,
                penRatio: (stats.penRatio || 0) / 100,
                flatPEN: stats.flatPEN || 0
              },
              skillMultiplier,
              dmgBonuses,
              defShred,
              resShred,
              enemy.def,
              enemy.res
            );
            damageType = "hybrid";
          } else {
            const baseStatusDamagePerProc = calculateStatusDamage(
              statusType,
              stats.ATK,
              dmgBonuses,
              resShred,
              enemy.res
            );
            const baseAnomalyBuildup = 1;
            const anomalyProficiency = (stats.anomalyProficiency || 0) / 100;
            const buildupRate = calculateAnomalyBuildup(baseAnomalyBuildup, anomalyProficiency);
            statusDamage = baseStatusDamagePerProc * buildupRate;
          }
          break;
        case "Stun":
          damageType = "daze";
          dazeContribution = calculateDazeContribution(
            1 * (1 + dazeBonus),
            // Apply daze bonus from agent/w-engine scoring
            stats.impact || 0,
            enemy.dazeGauge
          );
          directDamage = estimateDamage(
            {
              ATK: stats.ATK,
              critRate: stats.critRate / 100,
              critDMG: stats.critDMG / 100,
              penRatio: (stats.penRatio || 0) / 100,
              flatPEN: stats.flatPEN || 0
            },
            skillMultiplier,
            dmgBonuses,
            defShred,
            resShred,
            enemy.def,
            enemy.res
          );
          break;
        case "Attack":
          damageType = "direct";
          directDamage = estimateDamage(
            {
              ATK: stats.ATK,
              critRate: stats.critRate / 100,
              critDMG: stats.critDMG / 100,
              penRatio: (stats.penRatio || 0) / 100,
              flatPEN: stats.flatPEN || 0
            },
            skillMultiplier,
            dmgBonuses,
            defShred,
            resShred,
            enemy.def,
            enemy.res
          );
          break;
        case "Support":
        case "Defense":
        default:
          damageType = "direct";
          directDamage = estimateDamage(
            {
              ATK: stats.ATK,
              critRate: stats.critRate / 100,
              critDMG: stats.critDMG / 100,
              penRatio: (stats.penRatio || 0) / 100,
              flatPEN: stats.flatPEN || 0
            },
            skillMultiplier,
            dmgBonuses,
            defShred,
            resShred,
            enemy.def,
            enemy.res
          );
          break;
      }
      if (damageTaken > 0) {
        directDamage *= 1 + damageTaken;
        if (statusDamage > 0) statusDamage *= 1 + damageTaken;
        if (sheerForceDamage > 0) sheerForceDamage *= 1 + damageTaken;
        if (sharpDamage > 0) sharpDamage *= 1 + damageTaken;
      }
      weightedDirectDamage += directDamage * weight;
      weightedStatusDamage += statusDamage * weight;
      weightedSheerForceDamage += sheerForceDamage * weight;
      weightedSharpDamage += sharpDamage * weight;
      weightedDazeContribution += dazeContribution * weight;
    }
    let totalDamage = 0;
    if (weightedSharpDamage > 0) {
      totalDamage = weightedSharpDamage;
    } else if (weightedSheerForceDamage > 0) {
      totalDamage = weightedSheerForceDamage;
    } else if (weightedDazeContribution > 0) {
      totalDamage = weightedDirectDamage;
    } else {
      totalDamage = weightedDirectDamage + weightedStatusDamage;
    }
    return {
      directDamage: Math.round(weightedDirectDamage),
      statusDamage: weightedStatusDamage > 0 ? Math.round(weightedStatusDamage) : void 0,
      sheerForceDamage: weightedSheerForceDamage > 0 ? Math.round(weightedSheerForceDamage) : void 0,
      sharpDamage: weightedSharpDamage > 0 ? Math.round(weightedSharpDamage) : void 0,
      dazeContribution: weightedDazeContribution > 0 ? Math.round(weightedDazeContribution * 100) / 100 : void 0,
      totalDamage: Math.round(totalDamage),
      damageType
    };
  }
  /**
   * Resolve a conditional buff's ratio and cap at a given W-Engine refinement.
   *
   * Most conditionals are flat: their ratio/cap do not change with Overclock, so
   * the values on the condition itself are used. Where a condition carries an
   * Overclock map (e.g. Bloodmarrow Coffer, whose per-1% DMG and cap both scale),
   * the entry for the equipped refinement wins.
   *
   * Falls back to the flat ratio/cap - which hold the W5 values - whenever the
   * refinement is unknown or absent from the map, preserving previous behaviour.
   */
  resolveConditionScaling(condition, refinement) {
    let ratio = condition.ratio ?? 0;
    let cap = condition.cap;
    if (condition.Overclock && refinement !== void 0) {
      const rank = condition.Overclock[`W${refinement}`];
      if (rank) {
        if (rank.ratio !== void 0) ratio = rank.ratio;
        if (rank.cap !== void 0) cap = rank.cap;
      }
    }
    return { ratio, cap };
  }
  /**
   * Resolve a conditional buff's source stat from the damage-estimation stats object.
   * Values are in whole-number percent where applicable (e.g. critRate 120 = 120%),
   * matching how thresholds/ratios are expressed in the JSON data.
   */
  getConditionSourceStat(stats, sourceStat) {
    switch (sourceStat) {
      case "critRate":
        return stats.critRate;
      case "critDmg":
        return stats.critDMG;
      case "atk":
        return stats.ATK;
      case "hp":
        return stats.HP || 0;
      case "def":
        return stats.DEF || 0;
      case "penRatio":
        return stats.penRatio || 0;
      case "anomalyProficiency":
        return stats.anomalyProficiency || 0;
      case "anomalyMastery":
        return stats.anomalyMastery || 0;
      case "impact":
        return stats.impact || 0;
      default:
        return 0;
    }
  }
  /**
   * Normalize damage output to 0-100 scale
   * Uses role-specific benchmarks where ALL roles can hit 100
   *
   * @param damage - Total damage value
   * @param role - Agent role
   * @param dazeContribution - Optional daze value for Stun agents
   * @returns Normalized score (0-100)
   */
  normalizeDamageScore(damage, role, dazeContribution) {
    const DAMAGE_BENCHMARKS = {
      Attack: 5e4,
      // High burst damage per hit
      Anomaly: 45e3,
      // Status effect damage (per proc)
      Rupture: 5e4,
      // Sheer Force damage (ignores DEF but lower multiplier)
      Stun: 3e4,
      // Moderate direct damage
      Support: 15e3,
      // Lower expected damage (they contribute buffs instead)
      Defense: 2e4,
      // Low-moderate damage
      Armorer: 28e3
      // PROVISIONAL: Sharp DMG scales off DEF, a much smaller stat pool
      // than ATK, so a built Armorer lands around 55% of an Attack
      // agent's output. Recalibrate against real numbers on release.
    };
    if (role === "Stun" && dazeContribution !== void 0) {
      const damageBenchmark = DAMAGE_BENCHMARKS[role] || 3e4;
      const damageScore = damage / damageBenchmark * 50;
      const dazeScore = Math.min(dazeContribution / 0.8, 1) * 50;
      return Math.min(100, damageScore + dazeScore);
    }
    const benchmark = DAMAGE_BENCHMARKS[role] || 4e4;
    const normalized = damage / benchmark * 100;
    return Math.min(100, normalized);
  }
  /**
   * Check if agent breakpoints are loaded
   */
  areBreakpointsLoaded() {
    return this.breakpointsLoaded;
  }
  /**
   * Get agent breakpoints for display
   */
  getAgentBreakpoints(agentId) {
    return this.agentBreakpoints[agentId];
  }
  /**
   * Calculate disc quality score (average of all equipped discs)
   * Component 2 of composite build rating (30% weight)
   */
  calculateDiscQualityScore(equippedDiscs, agentId, upgradePlan, preferredBuildType) {
    if (!equippedDiscs || equippedDiscs.length === 0) {
      return 0;
    }
    const detectedBuildType = upgradePlan ? void 0 : this.resolveBuildType(equippedDiscs, agentId, preferredBuildType);
    const ratingToScore = {
      "VH": 110,
      // Top 3% globally - exceeds perfection
      "PHT": 105,
      // Top 5% - near-perfect
      SSS: 100,
      // Top 10% - perfect
      SS: 90,
      S: 80,
      A: 70,
      B: 60,
      C: 50,
      D: 40,
      F: 30
    };
    let totalScore = 0;
    equippedDiscs.forEach((disc) => {
      const result = this.calculateDiscScore(disc, agentId, detectedBuildType, upgradePlan);
      totalScore += ratingToScore[result.rating.grade] || 0;
    });
    return totalScore / 6;
  }
  /**
   * Calculate stat efficiency score
   * Component 3 of composite build rating (15% weight)
   * Rewards balanced stat allocation and penalizes wasted investment
   * Evaluates how well stats are distributed across priority vs non-priority stats
   *
   * @param stats - Character stats
   * @param breakpoints - Agent breakpoints configuration
   * @param agentId - Agent ID for detecting build-specific priority stats
   * @param detectedBuildType - Build type (CRIT, Anomaly, Support) for contextual stat priorities
   */
  calculateStatEfficiencyScore(stats, breakpoints, agentId, detectedBuildType) {
    let efficiencyScore = 50;
    const statMapping = {
      hp: stats.hp,
      atk: stats.atk,
      def: stats.def,
      impact: stats.impact,
      anomalyMastery: stats.anomalyMastery,
      critRate: stats.critRate,
      critDmg: stats.critDmg,
      anomalyProficiency: stats.anomalyProficiency,
      pen: stats.pen,
      penRatio: stats.penRatio,
      energyRegen: stats.energyRegen
    };
    let buildSpecificStatWeights = {};
    if (agentId && detectedBuildType && this.agentStatWeights[agentId]) {
      const buildData = this.agentStatWeights[agentId].builds?.[detectedBuildType];
      if (buildData) {
        Object.values(buildData.contextualWeights || {}).forEach((slotData) => {
          Object.values(slotData || {}).forEach((mainStatData) => {
            Object.entries(mainStatData.substatWeights || {}).forEach(([stat, weight]) => {
              buildSpecificStatWeights[stat] = Math.max(buildSpecificStatWeights[stat] || 0, weight);
            });
          });
        });
      }
    }
    let totalPriorityStatValue = 0;
    let totalNonPriorityStatValue = 0;
    let totalPriorityOptimal = 0;
    Object.keys(breakpoints.breakpoints).forEach((statKey) => {
      const breakpoint = breakpoints.breakpoints[statKey];
      const currentValue = statMapping[statKey] || 0;
      let isPriority = false;
      if (Object.keys(buildSpecificStatWeights).length > 0) {
        const statTypeMap = {
          critRate: ["CRIT_Rate"],
          critDmg: ["CRIT_DMG"],
          atk: ["ATK%", "ATK"],
          hp: ["HP%", "HP"],
          def: ["DEF%", "DEF"],
          anomalyProficiency: ["Anomaly_Proficiency"],
          anomalyMastery: ["Anomaly_Mastery"],
          pen: ["PEN"],
          penRatio: ["PEN_Ratio"],
          impact: ["Impact"],
          energyRegen: ["Energy_Regen"]
        };
        const possibleStatNames = statTypeMap[statKey] || [];
        isPriority = possibleStatNames.some(
          (statName) => (buildSpecificStatWeights[statName] || 0) >= 1
        );
      } else {
        isPriority = this.isPriorityStat(statKey, agentId, detectedBuildType, breakpoints);
      }
      if (isPriority && breakpoint.optimal > 0) {
        totalPriorityStatValue += currentValue;
        totalPriorityOptimal += breakpoint.optimal;
        if (currentValue > breakpoint.optimal) {
          const excessPercentage = (currentValue - breakpoint.optimal) / breakpoint.optimal * 100;
          if (excessPercentage <= 10) {
            efficiencyScore += excessPercentage * 0.3;
          } else if (excessPercentage <= 20) {
            efficiencyScore += 3 + (excessPercentage - 10) * 0.2;
          } else {
            efficiencyScore += 3 + 2 + (excessPercentage - 20) * 0.1;
          }
        }
      } else if (!isPriority && breakpoint.optimal === 0 && currentValue > 0) {
        totalNonPriorityStatValue += currentValue;
      }
    });
    if (totalPriorityOptimal > 0) {
      const priorityRatio = Math.min(1, totalPriorityStatValue / totalPriorityOptimal);
      efficiencyScore += priorityRatio * 20;
      if (totalNonPriorityStatValue > 0) {
        const wasteRatio = totalNonPriorityStatValue / totalPriorityOptimal;
        efficiencyScore -= Math.min(15, wasteRatio * 30);
      }
    }
    const isStatPriority = (statKey) => {
      if (Object.keys(buildSpecificStatWeights).length > 0) {
        const statTypeMap = {
          critRate: ["CRIT_Rate"],
          critDmg: ["CRIT_DMG"],
          atk: ["ATK%", "ATK"],
          hp: ["HP%", "HP"],
          def: ["DEF%", "DEF"],
          anomalyProficiency: ["Anomaly_Proficiency"],
          anomalyMastery: ["Anomaly_Mastery"],
          pen: ["PEN"],
          penRatio: ["PEN_Ratio"],
          impact: ["Impact"],
          energyRegen: ["Energy_Regen"]
        };
        const possibleStatNames = statTypeMap[statKey] || [];
        return possibleStatNames.some(
          (statName) => (buildSpecificStatWeights[statName] || 0) >= 1
        );
      } else {
        return this.isPriorityStat(statKey, agentId, detectedBuildType, breakpoints);
      }
    };
    const totalPriorityStats = Object.keys(breakpoints.breakpoints).filter((statKey) => {
      const breakpoint = breakpoints.breakpoints[statKey];
      const isPriority = isStatPriority(statKey);
      return isPriority && breakpoint.optimal > 0;
    }).length;
    const priorityStatCount = Object.keys(breakpoints.breakpoints).filter((statKey) => {
      const breakpoint = breakpoints.breakpoints[statKey];
      const isPriority = isStatPriority(statKey);
      const currentValue = statMapping[statKey] || 0;
      return isPriority && breakpoint.optimal > 0 && currentValue > breakpoint.min;
    }).length;
    if (totalPriorityStats >= 4) {
      if (priorityStatCount >= 3) {
        efficiencyScore += 10;
      } else if (priorityStatCount >= 2) {
        efficiencyScore += 5;
      }
    } else {
      if (priorityStatCount >= totalPriorityStats - 1) {
        efficiencyScore += 10;
      } else if (priorityStatCount >= 1) {
        efficiencyScore += 5;
      }
    }
    return Math.max(0, Math.min(100, efficiencyScore));
  }
  /**
   * Check if a stat is a priority stat for the agent
   * Uses agent-stat-weights.json for accurate, build-specific priority detection
   *
   * @param statKey - Breakpoint stat key (e.g., 'critRate', 'anomalyProficiency')
   * @param agentId - Agent ID for loading stat weights
   * @param buildType - Build type (CRIT, Anomaly, Support) for contextual priorities
   * @param breakpoints - Agent breakpoints (used only as fallback for legacy data)
   * @returns true if the stat is a priority stat (weight >= 1.0)
   */
  isPriorityStat(statKey, agentId, buildType, breakpoints) {
    const statTypeMap = {
      critRate: ["CRIT_Rate"],
      critDmg: ["CRIT_DMG"],
      atk: ["ATK%", "ATK"],
      hp: ["HP%", "HP"],
      def: ["DEF%", "DEF"],
      anomalyProficiency: ["Anomaly_Proficiency"],
      anomalyMastery: ["Anomaly_Mastery"],
      pen: ["PEN"],
      penRatio: ["PEN_Ratio"],
      impact: ["Impact"],
      energyRegen: ["Energy_Regen"]
    };
    if (agentId === "1091" && statKey === "anomalyProficiency") {
      return true;
    }
    if (agentId && this.agentStatWeights[agentId]) {
      const availableBuilds = Object.keys(this.agentStatWeights[agentId].builds || {});
      const selectedBuildType = buildType || availableBuilds[0];
      if (selectedBuildType) {
        const buildData = this.agentStatWeights[agentId].builds?.[selectedBuildType];
        if (buildData) {
          let maxWeight = 0;
          Object.values(buildData.contextualWeights || {}).forEach((slotData) => {
            Object.values(slotData || {}).forEach((mainStatData) => {
              const possibleStatNames = statTypeMap[statKey] || [];
              possibleStatNames.forEach((statName) => {
                const weight = mainStatData.substatWeights?.[statName] || 0;
                maxWeight = Math.max(maxWeight, weight);
              });
            });
          });
          return maxWeight >= 1;
        }
      }
    }
    if (breakpoints?.priorityStats && Array.isArray(breakpoints.priorityStats)) {
      const legacyStatTypeMap = {
        critRate: ["CRIT_Rate", "critRate"],
        critDmg: ["CRIT_DMG", "critDmg"],
        atk: ["ATK%", "ATK", "atk"],
        hp: ["HP%", "HP", "hp"],
        def: ["DEF%", "DEF", "def"],
        anomalyProficiency: ["Anomaly_Proficiency", "anomalyProficiency"],
        anomalyMastery: ["Anomaly_Mastery", "anomalyMastery"],
        pen: ["PEN", "pen"],
        penRatio: ["PEN_Ratio", "penRatio"],
        impact: ["Impact", "impact"],
        energyRegen: ["Energy_Regen", "energyRegen"]
      };
      const possibleStatNames = legacyStatTypeMap[statKey] || [];
      return possibleStatNames.some(
        (statName) => breakpoints.priorityStats.includes(statName)
      );
    }
    return false;
  }
  /**
   * Get W-Engine stat contributions with reduced weight
   */
  getWEngineStatContribution(wEngine) {
    if (!wEngine) {
      return {};
    }
    const contribution = {};
    const weight = EXTERNAL_STAT_WEIGHTS.WENGINE;
    if (wEngine.baseStatType === "DEF") {
      contribution.def = (wEngine.baseAtk || 0) * weight;
    } else {
      contribution.atk = (wEngine.baseAtk || 0) * weight;
    }
    if (wEngine.subStat) {
      const statType = wEngine.subStat.type;
      const value = wEngine.subStat.value * weight;
      switch (statType) {
        case "ATK%":
          contribution.atkpercent = value;
          break;
        case "HP%":
          contribution.hppercent = value;
          break;
        case "DEF%":
          contribution.defpercent = value;
          break;
        case "CRIT_Rate":
          contribution.critRate = value;
          break;
        case "CRIT_DMG":
          contribution.critDmg = value;
          break;
        case "PEN_Ratio":
          contribution.penRatio = value;
          break;
        case "Energy_Regen":
          contribution.energyRegen = value;
          break;
        case "Impact":
          contribution.impact = value;
          break;
        case "Anomaly_Proficiency":
          contribution.anomalyProficiency = value;
          break;
      }
    }
    return contribution;
  }
  /**
   * Get Mindscape stat contributions with reduced weight
   */
  getMindscapeStatContribution(agentId, mindscapeLevel) {
    if (!this.mindscapeData || mindscapeLevel === 0) {
      return {};
    }
    const agentMindscapes = this.mindscapeData.mindscapes[agentId];
    if (!agentMindscapes) {
      return {};
    }
    const contribution = {};
    const weight = EXTERNAL_STAT_WEIGHTS.MINDSCAPE;
    for (let level = 1; level <= mindscapeLevel; level++) {
      const bonuses = agentMindscapes[level];
      if (bonuses) {
        bonuses.forEach((bonus) => {
          const value = bonus.value * weight;
          switch (bonus.type) {
            case "ATK%":
              contribution.atkpercent = (contribution.atkpercent || 0) + value;
              break;
            case "HP%":
              contribution.hppercent = (contribution.hppercent || 0) + value;
              break;
            case "DEF%":
              contribution.defpercent = (contribution.defpercent || 0) + value;
              break;
            case "CRIT_Rate":
              contribution.critRate = (contribution.critRate || 0) + value;
              break;
            case "CRIT_DMG":
              contribution.critDmg = (contribution.critDmg || 0) + value;
              break;
            case "PEN_Ratio":
              contribution.penRatio = (contribution.penRatio || 0) + value;
              break;
            case "Energy_Regen":
              contribution.energyRegen = (contribution.energyRegen || 0) + value;
              break;
            case "Impact":
              contribution.impact = (contribution.impact || 0) + value;
              break;
            case "Anomaly_Proficiency":
              contribution.anomalyProficiency = (contribution.anomalyProficiency || 0) + value;
              break;
            case "Anomaly_Mastery":
              contribution.anomalyMastery = (contribution.anomalyMastery || 0) + value;
              break;
          }
        });
      }
    }
    return contribution;
  }
  /**
   * Apply weighted external stat contributions to base stats
   */
  applyWeightedStats(baseStats, wEngineContribution, mindscapeContribution) {
    const weightedStats = { ...baseStats };
    Object.keys(wEngineContribution).forEach((key) => {
      const statKey = key;
      weightedStats[statKey] = (weightedStats[statKey] || 0) + (wEngineContribution[statKey] || 0);
    });
    Object.keys(mindscapeContribution).forEach((key) => {
      const statKey = key;
      weightedStats[statKey] = (weightedStats[statKey] || 0) + (mindscapeContribution[statKey] || 0);
    });
    return weightedStats;
  }
  /**
   * Convert upgrade plan custom breakpoints to AgentBreakpoints format
   * This allows the existing scoring logic to work with custom user-defined breakpoints
   */
  convertUpgradePlanToBreakpoints(upgradePlan) {
    if (!upgradePlan.customBreakpoints) {
      return null;
    }
    const breakpoints = {};
    Object.keys(upgradePlan.customBreakpoints).forEach((statKey) => {
      breakpoints[statKey] = {
        min: upgradePlan.customBreakpoints[statKey].min,
        optimal: upgradePlan.customBreakpoints[statKey].optimal
      };
    });
    return {
      name: upgradePlan.name,
      breakpoints,
      priorityStats: [],
      // Not used when upgrade plan is active
      statWeights: {}
      // Not used when upgrade plan is active
    };
  }
  /**
   * Calculate composite build score
   * Combines 4 components:
   * - Breakpoint Score (40%): Meeting stat breakpoints
   * - Disc Quality Score (30%): Average rating of equipped discs
   * - Stat Efficiency Score (20%): Bonus for exceeding optimal, penalty for waste
   * - Set Bonus Score (10%): Whether set effects align with agent needs
   *
   * W-Engine and Mindscape stats are included with 0.25x weight
   *
   * NEW: If upgrade plan is provided, use custom breakpoints and priorities
   */
  calculateCompositeBuildScore(agentId, stats, equippedDiscs, wEngine, wEngineRefinement, mindscapeLevel = 0, agentName, agentRole, agentElement, agentLevel, agentScoring, wengineScoring, upgradePlan, preferredBuildType) {
    if (!equippedDiscs || equippedDiscs.length < 6) {
      const incompleteRating = BUILD_RATING_THRESHOLDS.find((r) => r.grade === "INCOMPLETE");
      return {
        score: 0,
        rating: incompleteRating || BUILD_RATING_THRESHOLDS[BUILD_RATING_THRESHOLDS.length - 1],
        breakdown: {
          message: `Incomplete build - ${equippedDiscs?.length || 0}/6 disc slots filled. Equip all 6 discs to receive a rating.`
        }
      };
    }
    const invalidDiscs = equippedDiscs.filter((disc) => hasValidationErrors(disc));
    if (invalidDiscs.length > 0) {
      const incompleteRating = BUILD_RATING_THRESHOLDS.find((r) => r.grade === "INCOMPLETE");
      return {
        score: 0,
        rating: incompleteRating || BUILD_RATING_THRESHOLDS[BUILD_RATING_THRESHOLDS.length - 1],
        breakdown: {
          message: `Incomplete build - ${invalidDiscs.length} disc${invalidDiscs.length > 1 ? "s have" : " has"} validation errors. Fix invalid discs to receive a rating.`
        }
      };
    }
    const earlyType = upgradePlan ? void 0 : this.resolveBuildType(equippedDiscs, agentId, preferredBuildType);
    const breakpoints = upgradePlan ? this.convertUpgradePlanToBreakpoints(upgradePlan) : this.breakpointsFor(agentId, earlyType);
    if (!breakpoints) {
      return {
        score: 0,
        rating: BUILD_RATING_THRESHOLDS[BUILD_RATING_THRESHOLDS.length - 1],
        breakdown: { message: "No breakpoints defined for this agent" }
      };
    }
    const wEngineContribution = this.getWEngineStatContribution(wEngine);
    const mindscapeContribution = this.getMindscapeStatContribution(
      agentId,
      mindscapeLevel
    );
    const weightedStats = this.applyWeightedStats(
      stats,
      wEngineContribution,
      mindscapeContribution
    );
    const detectedBuildType = upgradePlan ? void 0 : this.resolveBuildType(equippedDiscs, agentId, preferredBuildType);
    const breakpointResult = this.calculateBuildScore(agentId, weightedStats, detectedBuildType);
    const breakpointScore = breakpointResult.score;
    const discQualityScore = this.calculateDiscQualityScore(
      equippedDiscs,
      agentId,
      upgradePlan,
      // Pass upgrade plan to use custom priorities
      preferredBuildType
    );
    const statEfficiencyScore = this.calculateStatEfficiencyScore(
      weightedStats,
      breakpoints,
      agentId,
      detectedBuildType
    );
    let damageScore = 0;
    let damageEstimate = null;
    const isSupportProfile = this.isRoleProfile(detectedBuildType);
    if (agentName && agentRole && agentElement && !isSupportProfile) {
      let elementalDMGBonus = 0;
      const slot5Disc = equippedDiscs.find((d) => d.slot === "Drive5");
      if (slot5Disc?.mainStat.type.includes("DMG")) {
        elementalDMGBonus = slot5Disc.mainStat.value / 100;
      }
      damageEstimate = this.estimateBuildDamage(
        {
          ATK: weightedStats.atk,
          HP: weightedStats.hp,
          DEF: weightedStats.def,
          critRate: weightedStats.critRate,
          critDMG: weightedStats.critDmg,
          penRatio: weightedStats.penRatio,
          flatPEN: weightedStats.pen,
          anomalyProficiency: weightedStats.anomalyProficiency,
          anomalyMastery: weightedStats.anomalyMastery,
          impact: weightedStats.impact,
          level: agentLevel || 60,
          lacerationDamage: weightedStats.lacerationDamage
        },
        agentId,
        agentName,
        agentRole,
        agentElement,
        elementalDMGBonus,
        agentScoring,
        wengineScoring,
        wEngineRefinement
      );
      damageScore = this.normalizeDamageScore(
        damageEstimate.totalDamage,
        agentRole,
        damageEstimate.dazeContribution
      );
    }
    const W = isSupportProfile ? { ...BUILD_SCORE_WEIGHTS, BREAKPOINT: BUILD_SCORE_WEIGHTS.BREAKPOINT + BUILD_SCORE_WEIGHTS.DAMAGE_OUTPUT, DAMAGE_OUTPUT: 0 } : BUILD_SCORE_WEIGHTS;
    const compositeScore = breakpointScore * W.BREAKPOINT + discQualityScore * W.DISC_QUALITY + statEfficiencyScore * W.STAT_EFFICIENCY + damageScore * W.DAMAGE_OUTPUT;
    const rating = this.getBuildRating(compositeScore);
    return {
      score: Math.round(compositeScore * 10) / 10,
      rating,
      breakdown: {
        breakpointScore: Math.round(breakpointScore * 10) / 10,
        breakpointDetails: breakpointResult.breakdown,
        discQualityScore: Math.round(discQualityScore * 10) / 10,
        statEfficiencyScore: Math.round(statEfficiencyScore * 10) / 10,
        damageScore: damageScore > 0 ? Math.round(damageScore * 10) / 10 : void 0,
        damageEstimate,
        wEngineContribution,
        mindscapeContribution,
        componentWeights: W,
        roleProfile: isSupportProfile ? detectedBuildType : null
      }
    };
  }
  /**
   * Generate actionable feedback for improving a build
   * Returns prioritized suggestions based on what would have the most impact
   */
  generateBuildFeedback(agentId, stats, equippedDiscs, hasWEngine, isWEngineSpecialtyMatch, upgradePlan, preferredBuildType, agentRole) {
    const feedback = [];
    const breakpoints = this.breakpointsFor(agentId, this.isRoleProfile(preferredBuildType) && this.agentStatWeights[agentId]?.builds?.[preferredBuildType] ? preferredBuildType : void 0);
    const isArmorer = agentRole === "Armorer";
    if (!breakpoints) {
      feedback.push({
        priority: "low",
        category: "stat",
        message: "No optimization data available for this agent yet"
      });
      return feedback;
    }
    if (!hasWEngine) {
      feedback.push({
        priority: "high",
        category: "wengine",
        message: "Equip a W-Engine to boost your stats"
      });
    } else if (!isWEngineSpecialtyMatch) {
      feedback.push({
        priority: "medium",
        category: "wengine",
        message: "W-Engine specialty does not match agent - consider switching for full bonuses"
      });
    }
    const discSlots = ["Drive1", "Drive2", "Drive3", "Drive4", "Drive5", "Drive6"];
    const emptySlots = discSlots.filter((slot) => !equippedDiscs[slot]);
    if (emptySlots.length > 0) {
      const slotNames = emptySlots.map((s) => s.replace("Drive", "Drive ")).join(", ");
      feedback.push({
        priority: "high",
        category: "disc",
        message: `Equip discs in empty slots: ${slotNames}`
      });
    }
    const allDiscs = discSlots.map((slot) => equippedDiscs[slot]).filter((d) => d);
    const detectedBuildType = allDiscs.length > 0 ? this.resolveBuildType(allDiscs, agentId, preferredBuildType) : void 0;
    const discScores = [];
    discSlots.forEach((slot) => {
      const disc = equippedDiscs[slot];
      if (disc) {
        const scoreResult = this.calculateDiscScore(disc, agentId, detectedBuildType, upgradePlan);
        discScores.push({
          slot,
          score: scoreResult.score,
          grade: scoreResult.rating.grade
        });
      }
    });
    const statMapping = {
      hp: { value: stats.hp, label: "HP", unit: "", substatName: "HP%" },
      atk: { value: stats.atk, label: "ATK", unit: "", substatName: "ATK%" },
      def: { value: stats.def, label: "DEF", unit: "", substatName: "DEF%" },
      impact: { value: stats.impact, label: "Impact", unit: "", substatName: "Impact" },
      anomalyMastery: { value: stats.anomalyMastery, label: "Anomaly Mastery", unit: "", substatName: "Anomaly Mastery" },
      critRate: { value: stats.critRate, label: "CRIT Rate", unit: "%", substatName: "CRIT Rate" },
      critDmg: { value: stats.critDmg, label: "CRIT DMG", unit: "%", substatName: "CRIT DMG" },
      anomalyProficiency: { value: stats.anomalyProficiency, label: "Anomaly Proficiency", unit: "", substatName: "Anomaly Prof" },
      pen: { value: stats.pen, label: "PEN", unit: "", substatName: "PEN" },
      penRatio: { value: stats.penRatio, label: "PEN Ratio", unit: "%", substatName: "PEN Ratio" },
      energyRegen: { value: stats.energyRegen, label: "Energy Regen", unit: "%", substatName: "Energy Regen" }
    };
    if (!isArmorer && stats.critRate > 100) {
      const overcap = stats.critRate - 100;
      const message = stats.critRate >= 101 ? `CRIT Rate overcapped by ${overcap.toFixed(1)}% (${stats.critRate.toFixed(1)}% total)` : `CRIT Rate is overcapped - watch out for rolling more crit rate substats`;
      feedback.push({
        priority: "medium",
        category: "stat",
        message,
        stat: "critRate",
        currentValue: stats.critRate,
        targetValue: 100
      });
    }
    const buildStatWeights = {};
    if (detectedBuildType && this.agentStatWeights[agentId]) {
      const buildData = this.agentStatWeights[agentId].builds?.[detectedBuildType];
      if (buildData) {
        Object.values(buildData.contextualWeights || {}).forEach((slotData) => {
          Object.values(slotData || {}).forEach((mainStatData) => {
            Object.entries(mainStatData.substatWeights || {}).forEach(([stat, weight]) => {
              buildStatWeights[stat] = Math.max(buildStatWeights[stat] || 0, weight);
            });
          });
        });
      }
    }
    const statWeightsToUse = buildStatWeights;
    const substatToWeightKey = {
      "HP": "HP",
      "HP%": "HP%",
      "ATK": "ATK",
      "ATK%": "ATK%",
      "DEF": "DEF",
      "DEF%": "DEF%",
      "CRIT_Rate": "CRIT_Rate",
      "CRIT_DMG": "CRIT_DMG",
      "PEN": "PEN",
      "Anomaly_Proficiency": "Anomaly_Proficiency",
      "Anomaly_Mastery": "Anomaly_Mastery",
      "Impact": "Impact",
      "Energy_Regen": "Energy_Regen"
    };
    const statsNeedingImprovement = [];
    const breakpointToWeightKey = {
      "hp": "HP%",
      "atk": "ATK%",
      "def": "DEF%",
      "impact": "Impact",
      "anomalyMastery": "Anomaly_Mastery",
      "critRate": "CRIT_Rate",
      "critDmg": "CRIT_DMG",
      "anomalyProficiency": "Anomaly_Proficiency",
      "pen": "PEN",
      "penRatio": "PEN_Ratio",
      "energyRegen": "Energy_Regen"
    };
    Object.keys(breakpoints.breakpoints).forEach((statKey) => {
      const breakpoint = breakpoints.breakpoints[statKey];
      const statInfo = statMapping[statKey];
      if (!statInfo || breakpoint.optimal === 0) return;
      const current = statInfo.value;
      const optimal = breakpoint.optimal;
      if (statKey === "critRate" && (current >= optimal || current >= 100)) return;
      const weightKey = breakpointToWeightKey[statKey];
      const weight = weightKey ? statWeightsToUse[weightKey] || 0 : 0;
      if (current < optimal && weight >= 1) {
        const deficit = optimal - current;
        const deficitPercent = deficit / optimal;
        statsNeedingImprovement.push({
          stat: statKey,
          substatName: statInfo.substatName,
          deficit: deficitPercent,
          weight
        });
      }
    });
    statsNeedingImprovement.sort((a, b) => b.weight * b.deficit - a.weight * a.deficit);
    const discAnalysis = [];
    discSlots.forEach((slot) => {
      const disc = equippedDiscs[slot];
      if (!disc) return;
      const scoreResult = discScores.find((d) => d.slot === slot);
      if (!scoreResult) return;
      const wastedStats = [];
      const presentStats = [];
      const lowRollPriorityStats = [];
      disc.subStats.forEach((sub) => {
        const weightKey = substatToWeightKey[sub.type];
        presentStats.push(weightKey);
        let weight = statWeightsToUse[weightKey] || 0;
        if (weight >= 1 && sub.rolls && sub.rolls <= 2) {
          const displayName = sub.type.replace("_", " ").replace("%", "%");
          lowRollPriorityStats.push(displayName);
        }
        if (sub.type === "CRIT_Rate" && !isArmorer && stats.critRate >= 100) {
          wastedStats.push("CRIT Rate");
        } else if (weight < 1) {
          const displayName = sub.type.replace("_", " ").replace("%", "%");
          wastedStats.push(displayName);
        }
      });
      const missingPriorityStats = [];
      const mainStatWeightKey = disc.mainStat.type.replace("CRIT_Rate", "CRIT_Rate").replace("CRIT_DMG", "CRIT_DMG").replace("Anomaly_Proficiency", "Anomaly_Proficiency").replace("Anomaly_Mastery", "Anomaly_Mastery").replace("Energy_Regen", "Energy_Regen").replace("Pen_Ratio", "PEN_Ratio");
      Object.entries(statWeightsToUse).filter(([stat, weight]) => {
        const isCritRateAwkwardZone = stat === "CRIT_Rate" && stats.critRate > 30 && stats.critRate < 50;
        const hasHighWeight = weight >= 1;
        if (!isCritRateAwkwardZone && !hasHighWeight) {
          return false;
        }
        const isCritRateOvercap = stat === "CRIT_Rate" && !isArmorer && (stats.critRate >= 100 || stats.critRate >= breakpoints.breakpoints.critRate.optimal && stats.critRate >= 50);
        const isMainStatConflict = stat === mainStatWeightKey || stat.includes("ATK") && disc.mainStat.type.includes("ATK") || stat.includes("HP") && disc.mainStat.type.includes("HP") || stat.includes("DEF") && disc.mainStat.type.includes("DEF");
        return !isCritRateOvercap && !isMainStatConflict;
      }).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([stat]) => {
        if (!presentStats.includes(stat)) {
          const displayName = stat.replace("_", " ").replace("%", "%");
          missingPriorityStats.push(displayName);
        }
      });
      discAnalysis.push({
        slot,
        grade: scoreResult.grade,
        score: scoreResult.score,
        wastedStats,
        missingPriorityStats,
        lowRollPriorityStats
      });
    });
    const terribleDiscs = discAnalysis.filter((d) => d.grade === "D" || d.grade === "F");
    terribleDiscs.sort((a, b) => a.score - b.score);
    terribleDiscs.forEach((disc) => {
      let message = `Replace ${disc.slot.replace("Drive", "Drive ")} disc (rated ${disc.grade})`;
      if (disc.missingPriorityStats.length > 0) {
        message += ` - Substat Suggestion: ${disc.missingPriorityStats.slice(0, 3).join(", ")}`;
      } else if (disc.lowRollPriorityStats.length > 0) {
        const stats2 = disc.lowRollPriorityStats.slice(0, 2).join(", ");
        message += ` - Low rolls on: ${stats2}`;
      } else {
        message += ` - Poor substats overall`;
      }
      feedback.push({
        priority: "high",
        category: "disc",
        message
      });
    });
    const poorDiscs = discAnalysis.filter((d) => d.grade === "C");
    if (poorDiscs.length > 0 && terribleDiscs.length === 0) {
      poorDiscs.sort((a, b) => a.score - b.score);
      poorDiscs.slice(0, 2).forEach((disc) => {
        let message = `Upgrade ${disc.slot.replace("Drive", "Drive ")} (rated C)`;
        if (disc.missingPriorityStats.length > 0) {
          message += ` - Substat Suggestion: ${disc.missingPriorityStats.slice(0, 3).join(", ")}`;
        }
        feedback.push({
          priority: "medium",
          category: "disc",
          message
        });
      });
    }
    const okDiscs = discAnalysis.filter((d) => d.grade === "B");
    if (okDiscs.length > 0) {
      okDiscs.sort((a, b) => a.score - b.score);
      okDiscs.slice(0, 2).forEach((disc) => {
        let message = `${disc.slot.replace("Drive", "Drive ")} needs improvement (rated B)`;
        if (disc.missingPriorityStats.length > 0) {
          message += ` - Substat Suggestion: ${disc.missingPriorityStats.slice(0, 3).join(", ")}`;
        } else if (disc.lowRollPriorityStats.length > 0) {
          const stats2 = disc.lowRollPriorityStats.slice(0, 2).join(", ");
          message += ` - Low rolls on: ${stats2}`;
        }
        feedback.push({
          priority: "low",
          category: "disc",
          message
        });
      });
    }
    Object.keys(breakpoints.breakpoints).forEach((statKey) => {
      const breakpoint = breakpoints.breakpoints[statKey];
      const statInfo = statMapping[statKey];
      if (!statInfo || breakpoint.optimal === 0) return;
      const isPriority = this.isPriorityStat(statKey, agentId, detectedBuildType, breakpoints);
      const current = statInfo.value;
      const min = breakpoint.min;
      const optimal = breakpoint.optimal;
      if (current < min && isPriority) {
        const deficit = Math.round(min - current);
        feedback.push({
          priority: "high",
          category: "stat",
          message: `${statInfo.label} is ${Math.round(current)}${statInfo.unit} (need ${min}${statInfo.unit}) - ${deficit}${statInfo.unit} below minimum`,
          stat: statKey,
          currentValue: current,
          targetValue: min
        });
      } else if (current < optimal && current >= min && isPriority) {
        const deficit = Math.round(optimal - current);
        feedback.push({
          priority: "medium",
          category: "stat",
          message: `${statInfo.label} is ${Math.round(current)}${statInfo.unit} (optimal: ${optimal}${statInfo.unit}) - ${deficit}${statInfo.unit} to go`,
          stat: statKey,
          currentValue: current,
          targetValue: optimal
        });
      }
    });
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    feedback.sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      if (a.category === "disc" && b.category !== "disc") return -1;
      if (a.category !== "disc" && b.category === "disc") return 1;
      return 0;
    });
    const highPriorityDiscFeedback = feedback.filter((f) => f.priority === "high" && f.category === "disc");
    const otherFeedback = feedback.filter((f) => !(f.priority === "high" && f.category === "disc"));
    return [...highPriorityDiscFeedback, ...otherFeedback].slice(0, 5);
  }
};
// Role profiles added by ZZZ - Proxy Desk: "Support" (Apoyo) and "Defense" (Defensa), with targets taken from the
// official HoYoLAB guide. Their score has no estimated-damage part (its weight goes to the targets).
// 'Plan' (ZZZ - Proxy Desk): an extra profile built from the agent's HoYoLAB plan. Scored like the role profiles
// (no estimated damage; the plan's targets as breakpoints) and never picked by the disc detection.
__publicField(ScoringService, "ROLE_PROFILES", ["Support", "Defense", "Plan"]);
__publicField(ScoringService, "AUX_PROFILES", ["Plan"]);
ScoringService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], ScoringService);

// src/services/stat-calculator.service.ts
var import_rxjs3 = __toESM(require_cjs());
var StatCalculatorService = class {
  // OPTIMIZATION: Use shared disc set data service
  constructor(discSetDataService, http) {
    this.discSetDataService = discSetDataService;
    this.http = http;
    this.discSetDataService.loadDiscSetData();
    this.mindscapeDataPromise = this.loadMindscapeData();
  }
  discSetDataService;
  http;
  // OPTIMIZATION 4: Increased cache size for better performance
  statCache = /* @__PURE__ */ new Map();
  CACHE_SIZE_LIMIT = 1e4;
  // Up from 1000 for 20-30% speedup
  // Mindscape data loaded from mindscape-stats.json (manually curated source of truth)
  mindscapeData = null;
  mindscapeDataPromise = null;
  /**
   * Load mindscape stat bonuses from the manually-curated JSON file.
   * This is the source of truth for mindscape bonuses used in stat calculations.
   * Returns a promise that can be awaited to ensure data is loaded before use.
   */
  async loadMindscapeData() {
    try {
      this.mindscapeData = await (0, import_rxjs3.firstValueFrom)(
        this.http.get(versionedUrl("assets/data/mindscape-stats.json"))
      );
    } catch (error) {
      console.error("Failed to load mindscape data:", error);
    }
  }
  /**
   * Ensure disc set equipment data and mindscape data are loaded before calculating stats
   */
  async ensureDataLoaded() {
    await this.discSetDataService.loadDiscSetData();
    if (this.mindscapeDataPromise) {
      await this.mindscapeDataPromise;
    }
  }
  calculateFinalStats(agent, level, wEngine, discs, mindscapeLevel = 0, wEngineRefinement = 1, includeWEngineBonuses = true, includeMindscapeBonuses = true, includePassiveBonuses = true, enabledDiscs = {}, includeSetBonuses = true, include4pcBonuses = true) {
    const enabledDiscsKey = Object.keys(discs).map((slot) => `${slot}:${enabledDiscs[slot] ?? true}`).join(",");
    const cacheKey = this.generateCacheKey(agent.id, level, wEngine?.id, discs, mindscapeLevel, wEngineRefinement) + `:${includeWEngineBonuses}:${includeMindscapeBonuses}:${includePassiveBonuses}:${includeSetBonuses}:${include4pcBonuses}:${enabledDiscsKey}`;
    const cached = this.statCache.get(cacheKey);
    if (cached) {
      return cached;
    }
    const stats = {
      ...agent.lvl60Stats,
      impactpercent: 0,
      flatImpact: 0,
      // Flat Impact bonuses from passives
      anomalyMasteryPercent: 0,
      energyRegenPercent: 0,
      sheerForce: 0
      // Always reset to 0, will be calculated later
    };
    if (wEngine) {
      this.applyWEngineBaseStats(stats, wEngine);
    }
    let inGameScreenATK = 0;
    let inGameScreenHP = 0;
    const atkBeforeMindscape = stats.atk;
    const hpBeforeMindscape = stats.hp;
    if (includeMindscapeBonuses && mindscapeLevel > 0) {
      this.applyMindscapeStats(stats, agent, mindscapeLevel);
    } else {
    }
    const enabledDiscsOnly = Object.fromEntries(
      Object.entries(discs).filter(([slot, disc]) => disc && (enabledDiscs[slot] ?? true))
    );
    this.applyDiscMainStats(stats, enabledDiscsOnly);
    this.applyDiscSubStats(stats, enabledDiscsOnly);
    if (includeSetBonuses) {
      this.applySetBonuses(stats, enabledDiscsOnly, agent, wEngine, include4pcBonuses);
    } else {
      this.applyPercentageFormula(stats, agent, wEngine, enabledDiscsOnly);
    }
    if (includeSetBonuses && include4pcBonuses) {
      this.applyConditional4pcBonuses(stats, enabledDiscsOnly, agent);
    }
    if (includeMindscapeBonuses && mindscapeLevel > 0) {
      const tempStats = {
        ...agent.lvl60Stats,
        impactpercent: 0,
        flatImpact: 0,
        anomalyMasteryPercent: 0,
        energyRegenPercent: 0,
        sheerForce: 0
      };
      if (wEngine) {
        this.applyWEngineBaseStats(tempStats, wEngine);
      }
      this.applyDiscMainStats(tempStats, enabledDiscsOnly);
      this.applyDiscSubStats(tempStats, enabledDiscsOnly);
      if (includeSetBonuses) {
        this.applySetBonuses(tempStats, enabledDiscsOnly, agent, wEngine, include4pcBonuses);
      } else {
        this.applyPercentageFormula(tempStats, agent, wEngine, enabledDiscsOnly);
      }
      inGameScreenATK = tempStats.atk;
      inGameScreenHP = tempStats.hp;
    } else {
      inGameScreenATK = stats.atk;
      inGameScreenHP = stats.hp;
    }
    const finalEnergyRegenBeforePassives = stats.energyRegen * (1 + stats.energyRegenPercent / 100);
    const statsBeforeRefinement = {
      hp: stats.hp,
      atk: stats.atk,
      def: stats.def,
      impact: stats.impact,
      anomalyMastery: stats.anomalyMastery,
      energyRegen: finalEnergyRegenBeforePassives
      // Use final calculated Energy Regen for passive conditions
    };
    if (includePassiveBonuses && agent.scoring?.buffs) {
      this.applyPassiveScoringBonuses(stats, agent, statsBeforeRefinement);
    } else {
    }
    if (wEngine && includeWEngineBonuses && wEngine.specialty === agent.specialty && wEngine.effect.properties) {
      this.applyRefinementBonuses(stats, wEngine.effect.properties, wEngineRefinement);
    }
    if (includePassiveBonuses && agent.scoring?.buffs || wEngine && includeWEngineBonuses && wEngine.specialty === agent.specialty && wEngine.effect.properties) {
      this.applyPercentageFormula(stats, agent, wEngine, enabledDiscsOnly);
    }
    const finalEnergyRegen = stats.energyRegen * (1 + stats.energyRegenPercent / 100);
    const roundedInGameATK = Math.round(inGameScreenATK);
    const roundedInGameHP = Math.round(inGameScreenHP);
    const sheerForceFromATK = Math.floor(roundedInGameATK * 0.3);
    const sheerForceFromHP = Math.floor(roundedInGameHP * 0.1);
    const finalSheerForce = sheerForceFromATK + sheerForceFromHP + stats.sheerForce;
    const roundedATK = Math.round(stats.atk);
    const roundedHP = Math.round(stats.hp);
    const finalStats = {
      hp: roundedHP,
      hppercent: Math.round(stats.hppercent * 10) / 10,
      // Round to 1 decimal
      atk: roundedATK,
      atkpercent: Math.round(stats.atkpercent * 10) / 10,
      def: Math.round(stats.def),
      defpercent: Math.round(stats.defpercent * 10) / 10,
      impact: Math.round(stats.impact),
      impactpercent: Math.round(stats.impactpercent * 10) / 10,
      flatImpact: Math.round(stats.flatImpact),
      anomalyMastery: Math.round(stats.anomalyMastery),
      anomalyMasteryPercent: Math.round(stats.anomalyMasteryPercent * 10) / 10,
      critRate: Math.round(stats.critRate * 10) / 10,
      critDmg: Math.round(stats.critDmg * 10) / 10,
      anomalyProficiency: Math.round(stats.anomalyProficiency),
      pen: Math.round(stats.pen),
      penRatio: Math.round(stats.penRatio * 10) / 10,
      energyRegen: Math.round(finalEnergyRegen * 10) / 10,
      energyRegenPercent: Math.round(stats.energyRegenPercent * 10) / 10,
      sheerForce: finalSheerForce,
      // Armorer display stats - static, so they pass through untouched by the build
      lacerationDamage: stats.lacerationDamage,
      sharpnessAutoAccumulation: stats.sharpnessAutoAccumulation
    };
    this.addToCache(cacheKey, finalStats);
    return finalStats;
  }
  generateCacheKey(agentId, level, wEngineId, discs, mindscapeLevel, wEngineRefinement) {
    const discInfo = Object.entries(discs).filter(([_, disc]) => disc !== void 0).map(([slot, disc]) => {
      const subKey = disc.subStats.map((s) => `${s.type}:${s.value}`).join(",");
      return `${slot}:${disc.uid}:${disc.mainStat.type}:${disc.mainStat.value}:${subKey}`;
    }).sort().join("|");
    return `${agentId}:${level}:${wEngineId || "none"}:${mindscapeLevel}:${wEngineRefinement}:${discInfo}`;
  }
  addToCache(key, stats) {
    if (this.statCache.size >= this.CACHE_SIZE_LIMIT) {
      const deleteCount = Math.floor(this.CACHE_SIZE_LIMIT * 0.1);
      const keysToDelete = Array.from(this.statCache.keys()).slice(0, deleteCount);
      keysToDelete.forEach((k) => this.statCache.delete(k));
    }
    this.statCache.set(key, stats);
  }
  clearCache() {
    this.statCache.clear();
  }
  /**
   * Apply W-Engine base ATK and substat (BaseProperty and RandProperty)
   * These are ALWAYS applied when a W-Engine is equipped (included in in-game stats)
   */
  applyWEngineBaseStats(stats, wEngine) {
    if (wEngine.baseStatType === "DEF") {
      stats.def += wEngine.baseAtk;
    } else {
      stats.atk += wEngine.baseAtk;
    }
    const subStatType = wEngine.subStat.type;
    const subStatValue = wEngine.subStat.value;
    switch (subStatType) {
      case "ATK%":
        stats.atkpercent += subStatValue;
        break;
      case "CRIT_Rate":
        stats.critRate += subStatValue;
        break;
      case "CRIT_DMG":
        stats.critDmg += subStatValue;
        break;
      case "HP%":
        stats.hppercent += subStatValue;
        break;
      case "DEF%":
        stats.defpercent += subStatValue;
        break;
      case "PEN_Ratio":
        stats.penRatio += subStatValue;
        break;
      case "Energy_Regen":
        stats.energyRegenPercent += subStatValue;
        break;
      case "Impact":
        stats.impactpercent += subStatValue;
        break;
      case "Anomaly_Proficiency":
        stats.anomalyProficiency += subStatValue;
        break;
      case "Anomaly_Mastery":
        stats.anomalyMasteryPercent += subStatValue;
        break;
    }
  }
  /**
   * Apply W-Engine refinement bonuses based on refinement level
   * @param stats The stats object to modify
   * @param properties The refinement properties from the W-Engine
   * @param refinement The refinement level (1-5)
   */
  applyRefinementBonuses(stats, properties, refinement) {
    const refinementKey = `W${Math.min(Math.max(refinement, 1), 5)}`;
    properties.forEach((prop) => {
      const value = prop.values[refinementKey];
      const type = prop.type;
      switch (type) {
        case "ATK%":
          stats.atkpercent += value;
          break;
        case "HP%":
          stats.hppercent += value;
          break;
        case "DEF%":
          stats.defpercent += value;
          break;
        case "CRIT_Rate":
          stats.critRate += value;
          break;
        case "CRIT_DMG":
          stats.critDmg += value;
          break;
        case "PEN_Ratio":
          stats.penRatio += value;
          break;
        case "Energy_Regen":
          stats.energyRegenPercent += value;
          break;
        case "Impact":
          stats.impactpercent += value;
          break;
        case "Anomaly_Proficiency":
          stats.anomalyProficiency += value;
          break;
        case "Anomaly_Mastery":
          stats.anomalyMastery += value;
          break;
        case "Sheer_Force":
        case "Sheer Force":
          stats.sheerForce += value;
          break;
      }
    });
  }
  /**
   * Apply passive bonuses from agent's scoring buffs
   * These are bonuses that represent the agent's kit at optimal conditions
   * Supports conditional stat conversion (e.g., Alice: AM > 140 → +1.6 AP, Astra: ATK → +35% ATK)
   * @param statsBeforeRefinement - Stat values before W-Engine refinement bonuses (includes base + secondary stat + discs + set bonuses)
   */
  applyPassiveScoringBonuses(stats, agent, statsBeforeRefinement) {
    if (!agent.scoring?.buffs) {
      return;
    }
    agent.scoring.buffs.forEach((buff) => {
      let value = parseFloat(buff.value);
      const isPercentage = buff.format === "%";
      if (buff.condition) {
        let sourceStat = this.getStatValue(stats, buff.condition.sourceStat);
        if (statsBeforeRefinement) {
          const sourceStatKey = buff.condition.sourceStat;
          if (sourceStatKey === "hp") sourceStat = statsBeforeRefinement.hp;
          else if (sourceStatKey === "atk") sourceStat = statsBeforeRefinement.atk;
          else if (sourceStatKey === "def") sourceStat = statsBeforeRefinement.def;
          else if (sourceStatKey === "impact") sourceStat = statsBeforeRefinement.impact;
          else if (sourceStatKey === "anomalyMastery") sourceStat = statsBeforeRefinement.anomalyMastery;
          else if (sourceStatKey === "energyRegen") sourceStat = statsBeforeRefinement.energyRegen;
        }
        const excess = Math.max(0, sourceStat - buff.condition.threshold);
        value = excess * buff.condition.ratio;
        if (buff.condition.cap !== void 0) {
          value = Math.min(value, buff.condition.cap);
        }
      }
      switch (buff.type) {
        case "ATKBonus":
          if (isPercentage) {
            stats.atkpercent += value;
          } else {
            stats.atk += value;
          }
          break;
        case "HPBonus":
          if (isPercentage) {
            stats.hppercent += value;
          } else {
            stats.hp += value;
          }
          break;
        case "DEFBonus":
          if (isPercentage) {
            stats.defpercent += value;
          } else {
            stats.def += value;
          }
          break;
        case "CRITRateBonus":
          stats.critRate += value;
          break;
        case "CRITDMGBonus":
          stats.critDmg += value;
          break;
        case "PENRatioBonus":
          stats.penRatio += value;
          break;
        case "AnomalyProficiencyBonus":
        case "AnomalyProficiency":
          stats.anomalyProficiency += value;
          break;
        case "AnomalyMasteryBonus":
        case "AnomalyMastery":
          if (isPercentage) {
            stats.anomalyMasteryPercent += value;
          } else {
            stats.anomalyMastery += value;
          }
          break;
        case "ImpactBonus":
          if (isPercentage) {
            stats.impactpercent += value;
          } else {
            stats.flatImpact += value;
          }
          break;
        case "EnergyRegenBonus":
          if (isPercentage) {
            stats.energyRegenPercent += value;
          } else {
            stats.energyRegen += value;
          }
          break;
      }
    });
  }
  /**
   * Helper to get stat value by string key
   */
  getStatValue(stats, statKey) {
    const statMap = {
      "hp": "hp",
      "atk": "atk",
      "def": "def",
      "impact": "impact",
      "anomalyMastery": "anomalyMastery",
      "critRate": "critRate",
      "critDmg": "critDmg",
      "anomalyProficiency": "anomalyProficiency",
      "pen": "pen",
      "penRatio": "penRatio",
      "energyRegen": "energyRegen"
    };
    const mappedKey = statMap[statKey];
    return mappedKey ? stats[mappedKey] ?? 0 : 0;
  }
  /**
   * Apply mindscape stat bonuses based on mindscape level.
   * Reads from mindscape-stats.json (manually curated source of truth)
   * rather than agent.mindscapeEffects (which is populated by fragile regex parsing).
   * Falls back to agent.mindscapeEffects if the JSON file hasn't loaded yet.
   */
  applyMindscapeStats(stats, agent, mindscapeLevel) {
    if (mindscapeLevel === 0) {
      return;
    }
    if (this.mindscapeData) {
      const agentMindscapes = this.mindscapeData.mindscapes[agent.id];
      if (!agentMindscapes) {
        return;
      }
      for (let level = 1; level <= mindscapeLevel; level++) {
        const bonuses = agentMindscapes[level];
        if (!bonuses) continue;
        bonuses.forEach((bonus) => {
          const value = bonus.value;
          const type = bonus.type;
          const isFlat = bonus.format === "flat";
          switch (type) {
            case "ATK%":
              stats.atkpercent += value;
              break;
            case "HP%":
              stats.hppercent += value;
              break;
            case "DEF%":
              stats.defpercent += value;
              break;
            case "CRIT_Rate":
              stats.critRate += value;
              break;
            case "CRIT_DMG":
              stats.critDmg += value;
              break;
            case "PEN_Ratio":
              stats.penRatio += value;
              break;
            case "Energy_Regen":
              if (isFlat) {
                stats.energyRegen += value;
              } else {
                stats.energyRegenPercent += value;
              }
              break;
            case "Anomaly_Proficiency":
              stats.anomalyProficiency += value;
              break;
            case "Anomaly_Mastery":
              stats.anomalyMastery += value;
              break;
            case "Impact":
              stats.impact += value;
              break;
          }
        });
      }
      return;
    }
    if (!agent.mindscapeEffects) {
      return;
    }
    agent.mindscapeEffects.forEach((mindscape) => {
      if (mindscape.level <= mindscapeLevel && mindscape.statBonuses) {
        mindscape.statBonuses.forEach((bonus) => {
          if (!bonus.conditional) {
            const value = bonus.value;
            const type = bonus.type;
            switch (type) {
              case "ATK%":
                stats.atkpercent += value;
                break;
              case "HP%":
                stats.hppercent += value;
                break;
              case "DEF%":
                stats.defpercent += value;
                break;
              case "CRIT_Rate":
                stats.critRate += value;
                break;
              case "CRIT_DMG":
                stats.critDmg += value;
                break;
              case "PEN_Ratio":
                stats.penRatio += value;
                break;
              case "Energy_Regen":
                stats.energyRegenPercent += value;
                break;
              case "Anomaly_Proficiency":
                stats.anomalyProficiency += value;
                break;
              case "Anomaly_Mastery":
                stats.anomalyMastery += value;
                break;
              case "Impact":
                stats.impact += value;
                break;
            }
          }
        });
      }
    });
  }
  applyDiscMainStats(stats, discs) {
    Object.values(discs).forEach((disc) => {
      if (!disc) return;
      const mainStat = disc.mainStat;
      switch (mainStat.type) {
        case "HP":
          stats.hp += mainStat.value;
          break;
        case "HP%":
          stats.hppercent += mainStat.value;
          break;
        case "ATK":
          stats.atk += mainStat.value;
          break;
        case "ATK%":
          stats.atkpercent += mainStat.value;
          break;
        case "DEF":
          stats.def += mainStat.value;
          break;
        case "DEF%":
          stats.defpercent += mainStat.value;
          break;
        case "CRIT_Rate":
          stats.critRate += mainStat.value;
          break;
        case "CRIT_DMG":
          stats.critDmg += mainStat.value;
          break;
        case "Anomaly_Proficiency":
          stats.anomalyProficiency += mainStat.value;
          break;
        case "Anomaly_Mastery":
          stats.anomalyMasteryPercent += mainStat.value;
          break;
        case "PEN_Ratio":
          stats.penRatio += mainStat.value;
          break;
        case "Impact":
          stats.impactpercent += mainStat.value;
          break;
        case "Energy_Regen":
          stats.energyRegenPercent += mainStat.value;
          break;
        case "Element_DMG":
          break;
      }
    });
  }
  applyDiscSubStats(stats, discs) {
    Object.values(discs).forEach((disc) => {
      if (!disc) return;
      disc.subStats.forEach((subStat) => {
        switch (subStat.type) {
          case "HP":
            stats.hp += subStat.value;
            break;
          case "HP%":
            stats.hppercent += subStat.value;
            break;
          case "ATK":
            stats.atk += subStat.value;
            break;
          case "ATK%":
            stats.atkpercent += subStat.value;
            break;
          case "DEF":
            stats.def += subStat.value;
            break;
          case "DEF%":
            stats.defpercent += subStat.value;
            break;
          case "CRIT_Rate":
            stats.critRate += subStat.value;
            break;
          case "CRIT_DMG":
            stats.critDmg += subStat.value;
            break;
          case "Anomaly_Proficiency":
            stats.anomalyProficiency += subStat.value;
            break;
          case "PEN":
            stats.pen += subStat.value;
            break;
        }
      });
    });
  }
  applySetBonuses(stats, discs, agent, wEngine, include4pcBonuses = true) {
    const setCounts = /* @__PURE__ */ new Map();
    Object.values(discs).forEach((disc) => {
      if (!disc) return;
      const count = setCounts.get(disc.set) || 0;
      setCounts.set(disc.set, count + 1);
    });
    setCounts.forEach((count, setName) => {
      const equipmentData = this.discSetDataService.getDiscSet(setName);
      if (!equipmentData) {
        return;
      }
      if (count >= 2 && equipmentData.Desc2) {
        this.parseAndApplyBonus(equipmentData.Desc2, stats);
      }
      if (count >= 4 && include4pcBonuses) {
        this.apply4pcEffectBonuses(setName, stats, agent, false);
      }
    });
    this.applyPercentageFormula(stats, agent, wEngine, discs);
  }
  /**
   * Apply percentage-based stats according to ZZZ wiki formula:
   * Final Stat = (Base Value × (1 + Percentage Bonuses %)) + Additive Bonuses
   *
   * Where:
   * - Base Value = Agent base stats + W-Engine base ATK (for ATK only)
   * - Percentage Bonuses = All %HP, %ATK, %DEF from discs, W-Engine, mindscape, set bonuses
   * - Additive Bonuses = Flat HP/ATK/DEF from discs ONLY
   */
  applyPercentageFormula(stats, agent, wEngine, discs) {
    const baseHP = agent.lvl60Stats.hp;
    const baseATK = agent.lvl60Stats.atk;
    const baseDEF = agent.lvl60Stats.def;
    const baseImpact = agent.lvl60Stats.impact;
    const baseAnomalyMastery = agent.lvl60Stats.anomalyMastery;
    const wEngineBase = wEngine?.baseAtk || 0;
    const wEngineBaseIsDef = wEngine?.baseStatType === "DEF";
    const wEngineBaseATK = wEngineBaseIsDef ? 0 : wEngineBase;
    const wEngineBaseDEF = wEngineBaseIsDef ? wEngineBase : 0;
    let flatHPFromDiscs = stats.hp - baseHP;
    let flatATKFromDiscs = stats.atk - baseATK - wEngineBaseATK;
    let flatDEFFromDiscs = stats.def - baseDEF - wEngineBaseDEF;
    let flatAnomalyMasteryBonuses = stats.anomalyMastery - baseAnomalyMastery;
    const prev = stats.__pf;
    if (prev && this.idempotentPercent) {
      flatHPFromDiscs = prev.flatHP + (stats.hp - prev.hp);
      flatATKFromDiscs = prev.flatATK + (stats.atk - prev.atk);
      flatDEFFromDiscs = prev.flatDEF + (stats.def - prev.def);
      flatAnomalyMasteryBonuses = prev.flatAM + (stats.anomalyMastery - prev.am);
    }
    if (agent.hasHPAscension && agent.hpAscensionPercent) {
      const preAscensionBase = baseHP / (1 + agent.hpAscensionPercent / 100);
      const hpFromPercent = preAscensionBase * (stats.hppercent / 100);
      stats.hp = baseHP + hpFromPercent + flatHPFromDiscs;
    } else {
      stats.hp = baseHP * (1 + stats.hppercent / 100) + flatHPFromDiscs;
    }
    const calculatedATK = (baseATK + wEngineBaseATK) * (1 + stats.atkpercent / 100) + flatATKFromDiscs;
    stats.atk = calculatedATK;
    stats.def = (baseDEF + wEngineBaseDEF) * (1 + stats.defpercent / 100) + flatDEFFromDiscs;
    stats.anomalyMastery = baseAnomalyMastery * (1 + stats.anomalyMasteryPercent / 100) + flatAnomalyMasteryBonuses;
    stats.impact = Math.round(baseImpact * (1 + stats.impactpercent / 100) + stats.flatImpact);
    stats.__pf = { flatHP: flatHPFromDiscs, flatATK: flatATKFromDiscs, flatDEF: flatDEFFromDiscs, flatAM: flatAnomalyMasteryBonuses, hp: stats.hp, atk: stats.atk, def: stats.def, am: stats.anomalyMastery };
  }
  /**
   * Apply 4pc effect stat bonuses from equipment data
   * @param setName - Name of the disc set
   * @param stats - Current stats object
   * @param agent - Agent info for specialty checks
   * @param includeConditional - If false, only apply unconditional bonuses
   */
  apply4pcEffectBonuses(setName, stats, agent, includeConditional = true) {
    const equipmentData = this.discSetDataService.getDiscSet(setName);
    if (!equipmentData) {
      return;
    }
    if (!equipmentData["4pcEffect"]) {
      return;
    }
    const effect = equipmentData["4pcEffect"];
    if (!Array.isArray(effect)) {
      this.applyPropertiesArray(effect.Properties, stats);
    } else {
      effect.forEach((effectPart) => {
        if (effectPart.Condition && !includeConditional) {
          return;
        }
        if (!effectPart.Condition || this.evaluateCondition(effectPart.Condition, stats, agent)) {
          this.applyPropertiesArray(effectPart.Properties, stats);
        }
      });
    }
  }
  /**
   * Apply conditional 4pc bonuses AFTER final stats are calculated
   * This ensures conditionals check final stat values (with percentage bonuses applied)
   */
  applyConditional4pcBonuses(stats, discs, agent) {
    const setCounts = /* @__PURE__ */ new Map();
    Object.values(discs).forEach((disc) => {
      if (!disc) return;
      const count = setCounts.get(disc.set) || 0;
      setCounts.set(disc.set, count + 1);
    });
    setCounts.forEach((count, setName) => {
      if (count >= 4) {
        const equipmentData = this.discSetDataService.getDiscSet(setName);
        if (!equipmentData || !equipmentData["4pcEffect"]) {
          return;
        }
        const effect = equipmentData["4pcEffect"];
        if (Array.isArray(effect)) {
          effect.forEach((effectPart) => {
            if (effectPart.Condition && this.evaluateCondition(effectPart.Condition, stats, agent)) {
              this.applyPropertiesArray(effectPart.Properties, stats);
            }
          });
        }
      }
    });
  }
  /**
   * Evaluate if a condition is met based on current stats
   */
  evaluateCondition(condition, stats, agent) {
    if (condition.Type === "Specialty") {
      return agent.specialty === condition.Value;
    }
    if (condition.Type === "Element") {
      return agent.element === condition.Value;
    }
    if (condition.Type === "StatThreshold" && condition.Stat && condition.Operator) {
      const statMapping = {
        "Anomaly_Mastery": "anomalyMastery",
        "Anomaly_Proficiency": "anomalyProficiency",
        "CRIT_Rate": "critRate",
        "CRIT_RATE": "critRate",
        "CRIT_DMG": "critDmg",
        "ATK": "atk",
        "ATK%": "atkpercent",
        "HP": "hp",
        "HP%": "hppercent",
        "DEF": "def",
        "DEF%": "defpercent",
        "Impact": "impact",
        "PEN": "pen",
        "PEN_Ratio": "penRatio",
        "Energy_Regen": "energyRegen"
      };
      const statKey = statMapping[condition.Stat];
      if (!statKey) {
        console.warn(`Unknown stat in condition: ${condition.Stat}`);
        return false;
      }
      const currentValue = stats[statKey];
      const thresholdValue = condition.Value;
      switch (condition.Operator) {
        case ">=":
          return currentValue >= thresholdValue;
        case ">":
          return currentValue > thresholdValue;
        case "<=":
          return currentValue <= thresholdValue;
        case "<":
          return currentValue < thresholdValue;
        case "==":
          return currentValue === thresholdValue;
        default:
          console.warn(`Unknown operator in condition: ${condition.Operator}`);
          return false;
      }
    }
    console.warn(`Unknown condition type: ${condition.Type}`);
    return false;
  }
  /**
   * Apply an array of property bonuses to stats
   */
  applyPropertiesArray(properties, stats) {
    properties.forEach((prop) => {
      const statType = prop.Name;
      const value = prop.Format.includes("%") ? prop.Value / 100 : prop.Value;
      switch (statType) {
        case "ATK%":
          stats.atkpercent += value;
          break;
        case "HP%":
          stats.hppercent += value;
          break;
        case "DEF%":
          stats.defpercent += value;
          break;
        case "CRIT_Rate":
        case "CRIT_RATE":
          stats.critRate += value;
          break;
        case "CRIT_DMG":
          stats.critDmg += value;
          break;
        case "PEN_Ratio":
          stats.penRatio += value;
          break;
        case "Energy_Regen":
          stats.energyRegenPercent += value;
          break;
        case "Impact":
          stats.impactpercent += value;
          break;
        case "Anomaly_Proficiency":
          stats.anomalyProficiency += value;
          break;
        case "Anomaly_Mastery":
          stats.anomalyMasteryPercent += value;
          break;
        case "ATK":
          stats.atk += value;
          break;
        case "HP":
          stats.hp += value;
          break;
        case "DEF":
          stats.def += value;
          break;
        case "PEN":
          stats.pen += value;
          break;
      }
    });
  }
  /**
   * Parse bonus description and apply stat changes
   */
  parseAndApplyBonus(description, stats) {
    const percentMatch = description.match(/(ATK|HP|DEF|CRIT Rate|CRIT DMG|PEN Ratio|Energy Regen|Impact|Anomaly Mastery)\s*\+\s*(\d+(?:\.\d+)?)%/i);
    const flatMatch = description.match(/(Anomaly Proficiency)\s*\+\s*(\d+)/i);
    if (percentMatch) {
      const [, stat, value] = percentMatch;
      const numValue = parseFloat(value);
      switch (stat.toUpperCase()) {
        case "ATK":
          stats.atkpercent += numValue;
          break;
        case "HP":
          stats.hppercent += numValue;
          break;
        case "DEF":
          stats.defpercent += numValue;
          break;
        case "CRIT RATE":
          stats.critRate += numValue;
          break;
        case "CRIT DMG":
          stats.critDmg += numValue;
          break;
        case "PEN RATIO":
          stats.penRatio += numValue;
          break;
        case "ENERGY REGEN":
          stats.energyRegenPercent += numValue;
          break;
        case "IMPACT":
          stats.impactpercent += numValue;
          break;
        case "ANOMALY MASTERY":
          stats.anomalyMasteryPercent += numValue;
          break;
      }
    } else if (flatMatch) {
      const [, stat, value] = flatMatch;
      const numValue = parseInt(value);
      if (stat.includes("Proficiency")) {
        stats.anomalyProficiency += numValue;
      }
    }
  }
  getSetBonuses(discs) {
    const setCounts = /* @__PURE__ */ new Map();
    Object.values(discs).forEach((disc) => {
      if (!disc) return;
      const count = setCounts.get(disc.set) || 0;
      setCounts.set(disc.set, count + 1);
    });
    const activeBonuses = [];
    setCounts.forEach((count, setName) => {
      const equipmentData = this.discSetDataService.getDiscSet(setName);
      if (!equipmentData) return;
      if (count >= 2 && equipmentData.Desc2) {
        activeBonuses.push(`${setName} (2pc): ${equipmentData.Desc2}`);
      }
    });
    return activeBonuses;
  }
  /**
   * Get active 4pc effect stat bonuses for UI display
   * Returns formatted strings similar to 2pc bonuses
   * Only includes conditional bonuses when conditions are met
   */
  get4pcEffectBonuses(discs, agent, wEngine, mindscapeLevel = 0, wEngineRefinement = 1) {
    const setCounts = /* @__PURE__ */ new Map();
    Object.values(discs).forEach((disc) => {
      if (!disc) return;
      const count = setCounts.get(disc.set) || 0;
      setCounts.set(disc.set, count + 1);
    });
    const currentStats = this.calculateFinalStats(agent, 60, wEngine, discs, mindscapeLevel, wEngineRefinement);
    const active4pcBonuses = [];
    setCounts.forEach((count, setName) => {
      if (count >= 4) {
        const equipmentData = this.discSetDataService.getDiscSet(setName);
        if (equipmentData && equipmentData["4pcEffect"]) {
          const effect = equipmentData["4pcEffect"];
          const statMap = /* @__PURE__ */ new Map();
          if (!Array.isArray(effect)) {
            effect.Properties.forEach((prop) => {
              const isPercentage = prop.Format && prop.Format.includes("%");
              const value = isPercentage ? prop.Value / 100 : prop.Value;
              const formattedStatName = prop.Name2.replace(/_/g, " ");
              const existing = statMap.get(formattedStatName) || 0;
              statMap.set(formattedStatName, existing + value);
            });
          } else {
            effect.forEach((effectPart) => {
              if (!effectPart.Condition || this.evaluateCondition(effectPart.Condition, currentStats, agent)) {
                effectPart.Properties.forEach((prop) => {
                  const isPercentage = prop.Format && prop.Format.includes("%");
                  const value = isPercentage ? prop.Value / 100 : prop.Value;
                  const formattedStatName = prop.Name2.replace(/_/g, " ");
                  const existing = statMap.get(formattedStatName) || 0;
                  statMap.set(formattedStatName, existing + value);
                });
              }
            });
          }
          const statParts = [];
          statMap.forEach((value, statName) => {
            const isPercentStat = statName.includes("RATE") || statName.includes("DMG") || statName.includes("%") || value < 100;
            const formattedValue = isPercentStat ? `${value}%` : `${value}`;
            statParts.push(`${statName}: +${formattedValue}`);
          });
          if (statParts.length > 0) {
            active4pcBonuses.push(`${setName} (4pc): ${statParts.join(", ")}`);
          }
        }
      }
    });
    return active4pcBonuses;
  }
};
StatCalculatorService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], StatCalculatorService);

// src/services/skill-parser.service.ts
var import_rxjs4 = __toESM(require_cjs());
var SkillParserService = class {
  constructor(http) {
    this.http = http;
  }
  http;
  skillMultipliers = {};
  loaded = false;
  /**
   * Load and parse skill multipliers for all agents
   * NOTE: Currently disabled as character skill files (assets/data/character/*.json) don't exist
   * The app uses default multipliers instead (see getAgentMultiplier() below)
   */
  async loadSkillMultipliers(agentIds) {
    if (this.loaded) return;
    this.loaded = true;
  }
  /**
   * Parse skill multipliers from a character JSON file
   */
  async parseAgentSkills(agentId) {
    try {
      const characterData = await (0, import_rxjs4.firstValueFrom)(
        this.http.get(versionedUrl(`assets/data/character/${agentId}.json`))
      );
      const skills = characterData.Skill || {};
      const basicAttack = this.extractBasicAttackMultiplier(skills.Basic);
      const specialAttack = this.extractSpecialAttackMultiplier(skills.Special, false);
      const exSpecialAttack = this.extractSpecialAttackMultiplier(skills.Special, true);
      const ultimate = this.extractUltimateMultiplier(skills.Chain);
      const averageMultiplier = (basicAttack * 0.4 + // 40% basic attacks
      specialAttack * 0.2 + // 20% special attacks
      exSpecialAttack * 0.2 + // 20% EX special attacks
      ultimate * 0.2) / 100;
      this.skillMultipliers[agentId] = {
        agentId,
        agentName: characterData.Name || "Unknown",
        averageMultiplier,
        basicAttack: basicAttack / 100,
        specialAttack: specialAttack / 100,
        exSpecialAttack: exSpecialAttack / 100,
        ultimate: ultimate / 100
      };
    } catch (error) {
      if (!environment.production) {
        console.debug(`Skill data not found for agent ${agentId} (optional)`);
      }
    }
  }
  /**
   * Extract basic attack multiplier (weighted average of combo)
   */
  extractBasicAttackMultiplier(basicSkill) {
    if (!basicSkill?.Description) return 250;
    let totalDamage = 0;
    let hitCount = 0;
    const basicAttackSection = basicSkill.Description.find(
      (desc) => desc.Name?.includes("Basic Attack") && desc.Param
    );
    if (basicAttackSection?.Param) {
      for (const param of basicAttackSection.Param) {
        if (param.Name?.includes("DMG Multiplier") && param.Param) {
          const skillId = Object.keys(param.Param)[0];
          const skillData = param.Param[skillId];
          if (skillData.DamagePercentage) {
            totalDamage += skillData.DamagePercentage;
            hitCount++;
          }
        }
      }
    }
    return hitCount > 0 ? totalDamage / hitCount : 250;
  }
  /**
   * Extract special attack multiplier
   */
  extractSpecialAttackMultiplier(specialSkill, isEX) {
    if (!specialSkill?.Description) return isEX ? 500 : 300;
    const specialSection = specialSkill.Description.find((desc) => {
      if (!desc.Name) return false;
      return isEX ? desc.Name.includes("EX Special") && !desc.Name.includes("(Quick Launch)") : desc.Name.includes("Special Attack") && !desc.Name.includes("EX") && !desc.Name.includes("(Quick Launch)");
    });
    if (specialSection?.Param) {
      const dmgParam = specialSection.Param.find(
        (p) => p.Name?.includes("DMG Multiplier") && p.Param
      );
      if (dmgParam?.Param) {
        const skillId = Object.keys(dmgParam.Param)[0];
        const skillData = dmgParam.Param[skillId];
        if (skillData.DamagePercentage) {
          return skillData.DamagePercentage;
        }
      }
    }
    return isEX ? 500 : 300;
  }
  /**
   * Extract ultimate multiplier
   */
  extractUltimateMultiplier(chainSkill) {
    if (!chainSkill?.Description) return 800;
    const ultimateSection = chainSkill.Description.find(
      (desc) => desc.Name?.includes("Ultimate")
    );
    if (ultimateSection?.Param) {
      const dmgParam = ultimateSection.Param.find(
        (p) => p.Name?.includes("DMG Multiplier") && p.Param
      );
      if (dmgParam?.Param) {
        const skillId = Object.keys(dmgParam.Param)[0];
        const skillData = dmgParam.Param[skillId];
        if (skillData.DamagePercentage) {
          return skillData.DamagePercentage;
        }
      }
    }
    return 800;
  }
  /**
   * Get skill multiplier for an agent
   * Returns a default multiplier if character file doesn't exist (e.g., new characters)
   */
  getAgentMultiplier(agentId) {
    const multiplier = this.skillMultipliers[agentId];
    if (!multiplier) {
      return 2.5;
    }
    return multiplier.averageMultiplier;
  }
  /**
   * Get detailed skill multipliers for an agent
   */
  getAgentSkillBreakdown(agentId) {
    return this.skillMultipliers[agentId] || null;
  }
  /**
   * Check if skill multipliers are loaded
   */
  areMultipliersLoaded() {
    return this.loaded;
  }
  /**
   * Get all loaded multipliers
   */
  getAllMultipliers() {
    return this.skillMultipliers;
  }
};
SkillParserService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], SkillParserService);

// src/services/disc-set-data.service.ts
var import_rxjs5 = __toESM(require_cjs());

// src/constants/disc-set-ids.ts
var DISC_SET_EQUIPMENT_IDS = [
  "31000",
  // Woodpecker Electro
  "31100",
  // Puffer Electro
  "31200",
  // Shockstar Disco
  "31300",
  // Freedom Blues
  "31400",
  // Hormone Punk
  "31500",
  // Soul Rock
  "31600",
  // Swing Jazz
  "31800",
  // Chaos Jazz
  "31900",
  // Proto Punk
  "32200",
  // Inferno Metal
  "32300",
  // Chaotic Metal
  "32400",
  // Thunder Metal
  "32500",
  // Polar Metal
  "32600",
  // Fanged Metal
  "32700",
  // Branch & Blade Song
  "32800",
  // Astral Voice
  "32900",
  // Shadow Harmony
  "33000",
  // Phaethon's Melody
  "33100",
  // Yunkui Tales
  "33200",
  // King of the Summit
  "33300",
  // Dawn's Bloom
  "33400",
  // Moonlight Lullaby
  "33500",
  // White Water Ballad
  "33600",
  // Shining Aria
  "33700",
  // Bunny in Wonderland
  "33800",
  // Notes From the Chained
  "33900",
  // Wuthering Salon
  "34000",
  // The Sky Ablaze
  "34100",
  // Feathered Fate
  "34200",
  // Thorned Rose
  "34300",
  // Monument of the Star
  "34400"
  // Bloodwing Nocturne
];

// src/services/disc-set-data.service.ts
var DiscSetDataService = class {
  constructor(http) {
    this.http = http;
  }
  http;
  discSetEquipmentData = {};
  loadPromise = null;
  isLoaded = false;
  /**
   * Load disc set equipment data once and cache it
   * Subsequent calls return immediately if already loaded
   */
  async loadDiscSetData() {
    if (this.isLoaded) {
      return Promise.resolve();
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }
    this.loadPromise = this.loadDataInternal();
    return this.loadPromise;
  }
  async loadDataInternal() {
    try {
      const promises = DISC_SET_EQUIPMENT_IDS.map(
        (id) => (0, import_rxjs5.firstValueFrom)(
          this.http.get(versionedUrl(`assets/data/equipment/${id}.json`))
        ).catch(() => null)
      );
      const results = await Promise.all(promises);
      results.forEach((data) => {
        if (data) {
          this.discSetEquipmentData[data.Name] = data;
        }
      });
      this.isLoaded = true;
    } catch (error) {
      console.error("DiscSetDataService: Failed to load disc set equipment data:", error);
      throw error;
    }
  }
  /**
   * Get disc set equipment data (must call loadDiscSetData first)
   */
  getDiscSetEquipmentData() {
    if (!this.isLoaded) {
      console.warn("DiscSetDataService: Data not loaded yet, returning empty object");
      return {};
    }
    return this.discSetEquipmentData;
  }
  /**
   * Get specific disc set by name
   */
  getDiscSet(setName) {
    return this.discSetEquipmentData[setName];
  }
  /**
   * Check if data is loaded
   */
  isDataLoaded() {
    return this.isLoaded;
  }
};
DiscSetDataService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], DiscSetDataService);

// src/constants/special-element-icons.ts
var SPECIAL_ELEMENT_ICONS = {
  "1091": "Frost",
  // Miyabi - Ice variant
  "1371": "AuricInk",
  // Yi Xuan - Ether variant
  "1431": "HonedEdge",
  // Ye Shunguang - Physical variant
  "1601": "GenesisFlare"
  // Sunbringer - Fire variant
};
function getSpecialElementIcon(agentId) {
  return SPECIAL_ELEMENT_ICONS[agentId.toString()];
}
var SPECIAL_ELEMENT_ICON_FILES = Object.fromEntries(
  Object.values(SPECIAL_ELEMENT_ICONS).map((name) => [name, `Icon${name}.webp`])
);

// src/services/data-transformer.service.ts
var DataTransformerService = class {
  constructor(mappingService) {
    this.mappingService = mappingService;
  }
  mappingService;
  /**
   * Transform raw agents JSON to Agent[] format
   */
  transformAgents(rawData) {
    const agents = [];
    if (Array.isArray(rawData)) {
      rawData.forEach((rawAgent, index) => {
        try {
          const id = String(rawAgent.id);
          const agent = this.transformSingleAgent(id, rawAgent);
          if (agent) {
            agents.push(agent);
          }
        } catch (error) {
          console.warn(`Failed to transform agent at index ${index}:`, error);
        }
      });
    } else {
      for (const [id, rawAgent] of Object.entries(rawData)) {
        try {
          const agent = this.transformSingleAgent(id, rawAgent);
          if (agent) {
            agents.push(agent);
          }
        } catch (error) {
          console.warn(`Failed to transform agent ${id}:`, error);
        }
      }
    }
    return agents;
  }
  /**
   * Transform a single raw agent to Agent format
   */
  transformSingleAgent(id, rawAgent) {
    const name = rawAgent.name || rawAgent.EN;
    const element = rawAgent.element?.id || rawAgent.element;
    const specialty = rawAgent.specialty?.id || rawAgent.type;
    const rarity = rawAgent.rarity || (rawAgent.rank >= 4 ? "S" : "A");
    if (!name || !element && element !== 0 || !specialty && specialty !== 0) {
      return null;
    }
    let hasHPAscension = false;
    let hpAscensionPercent = 0;
    if (rawAgent.extra_ascension) {
      const level60Phase = rawAgent.extra_ascension.find((phase) => phase.max_level === 60);
      if (level60Phase && level60Phase.props) {
        const hpProp = level60Phase.props.find((prop) => prop.id === 11102);
        if (hpProp) {
          hasHPAscension = true;
          hpAscensionPercent = hpProp.value / 100;
        }
      }
    } else if (rawAgent.ExtraLevel) {
      const finalPhase = rawAgent.ExtraLevel["6"];
      if (finalPhase && finalPhase.Extra && finalPhase.Extra["11102"]) {
        hasHPAscension = true;
        hpAscensionPercent = finalPhase.Extra["11102"].Value / 100;
      }
    }
    const lvl60Stats = this.extractLevel60Stats(rawAgent, hasHPAscension, hpAscensionPercent);
    if (!lvl60Stats) {
      console.warn(`No level 60 stats found for agent ${name}`);
      return null;
    }
    const mappedElement = this.mappingService.getElement(element);
    const mappedSpecialty = this.mappingService.getSpecialty(specialty);
    let icon;
    if (rawAgent.Icon && !rawAgent.Icon.startsWith("IconRole")) {
      const iconFileName = rawAgent.Icon.endsWith(".webp") ? rawAgent.Icon : `${rawAgent.Icon}.webp`;
      icon = `assets/data/images/agents/${iconFileName}`;
    } else {
      const iconFileName = this.normalizeAgentNameForIcon(name);
      icon = `assets/data/images/agents/${iconFileName}.webp`;
    }
    const iconThumb = icon.replace("/images/agents/", "/images/agents/thumbs/").replace(/\.(png|jpg|jpeg)$/i, ".webp");
    const elementIcon = `assets/data/images/elements/Icon${mappedElement}.webp`;
    const specialElementIcon = getSpecialElementIcon(id);
    const specialtyIcon = `assets/data/images/roles/Icon${mappedSpecialty === "Attack" ? "AttackType" : mappedSpecialty}.webp`;
    return {
      id,
      name,
      rarity: rarity === "S" ? "S" : "A",
      element: mappedElement,
      specialty: mappedSpecialty,
      lvl60Stats,
      icon,
      iconThumb,
      elementIcon,
      specialElementIcon,
      specialtyIcon,
      scoring: rawAgent.scoring,
      // Include scoring data (buffs, debuffs, dazeBonus)
      hasHPAscension: hasHPAscension ? true : void 0,
      hpAscensionPercent: hasHPAscension ? hpAscensionPercent : void 0
    };
  }
  /**
   * Extract level 60 base stats from raw agent data
   */
  extractLevel60Stats(rawAgent, hasHPAscension = false, hpAscensionPercent = 0) {
    if (rawAgent.lvl60_stats) {
      const lvl60 = rawAgent.lvl60_stats;
      const stats2 = rawAgent.stats || rawAgent.Stats;
      let displayHP = Math.round(lvl60.HpMax || 0);
      if (hasHPAscension && hpAscensionPercent > 0) {
        displayHP = Math.round(displayHP * (1 + hpAscensionPercent / 100));
      }
      const corePhase = (rawAgent.extra_ascension || []).find((phase) => phase.max_level === 60);
      const coreAtkPercent = (corePhase?.props?.find((prop) => prop.id === 12102)?.value || 0) / 100;
      return {
        hp: displayHP,
        hppercent: 0,
        // Armorer agents (e.g. Claret) have no ATK stat at all - the game shows
        // Laceration DMG in its place. A 0 here is intentional, not missing data:
        // their Sharp DMG scales off DEF instead. See calculateSharpDamage().
        atk: Math.round((lvl60.Attack || 0) / (1 + coreAtkPercent / 100)),
        atkpercent: coreAtkPercent,
        def: Math.round(lvl60.Defence || 0),
        defpercent: 0,
        impact: Math.round(lvl60.BreakStun || stats2?.BreakStun || 0),
        impactpercent: 0,
        flatImpact: 0,
        anomalyMastery: Math.round(lvl60.ElementAbnormalPower || stats2?.ElementAbnormalPower || 0),
        anomalyMasteryPercent: 0,
        critRate: (lvl60.Crit || 500) / 100,
        critDmg: (lvl60.CritDamage || 5e3) / 100,
        anomalyProficiency: Math.round(lvl60.ElementMystery || stats2?.ElementMystery || 0),
        pen: Math.round(lvl60.PenDelta || 0),
        penRatio: (lvl60.PenRate || 0) / 100,
        energyRegen: (lvl60.SpBarPoint || 12) / 10,
        // 12 / 10 = 1.2
        energyRegenPercent: 0,
        sheerForce: 0,
        // Armorer display stats - static per agent, absent for non-Armorers
        lacerationDamage: lvl60.LacerationDamage !== void 0 ? lvl60.LacerationDamage / 100 : void 0,
        sharpnessAutoAccumulation: lvl60.SharpnessAutoAccumulation !== void 0 ? lvl60.SharpnessAutoAccumulation / 10 : void 0
      };
    }
    const stats = rawAgent.Stats;
    if (stats && rawAgent.Level) {
      const level6 = rawAgent.Level?.["6"];
      const baseHp = stats.HpMax || 0;
      const baseAtk = stats.Attack || 0;
      const baseDef = stats.Defence || 0;
      const critRate = (stats.Crit || 500) / 100;
      const critDmg = (stats.CritDamage || 5e3) / 100;
      let impact = stats.BreakStun || 0;
      const anomalyMastery = stats.ElementAbnormalPower || 0;
      const anomalyProficiency = stats.ElementMystery || 0;
      const penRatio = (stats.PenRate || stats.PenDelta || 0) / 100;
      const energyRegen = (stats.SpRecover || stats.SpBarPoint || 120) / 100;
      let extraAtk = 0;
      let extraImpact = 0;
      if (rawAgent.ExtraLevel) {
        const finalPhase = rawAgent.ExtraLevel["6"];
        if (finalPhase && finalPhase.Extra) {
          const extra = finalPhase.Extra;
          if (extra["12101"]) {
            extraAtk = extra["12101"].Value || 0;
          }
          if (extra["12201"]) {
            extraImpact = extra["12201"].Value || 0;
          }
        }
      }
      impact += extraImpact;
      const rarity2 = rawAgent.Rarity || 3;
      const statMultiplier = rarity2 >= 4 ? 2.32 : 2.2;
      const finalHp = Math.round((baseHp + (level6?.HpMax || 0)) * statMultiplier);
      const finalAtk = Math.round((baseAtk + (level6?.Attack || 0)) * statMultiplier + extraAtk);
      const finalDef = Math.round((baseDef + (level6?.Defence || 0)) * statMultiplier);
      return {
        hp: Math.round(finalHp),
        hppercent: 0,
        atk: Math.round(finalAtk),
        atkpercent: 0,
        def: Math.round(finalDef),
        defpercent: 0,
        impact: Math.round(impact),
        impactpercent: 0,
        flatImpact: 0,
        anomalyMastery: Math.round(anomalyMastery),
        anomalyMasteryPercent: 0,
        critRate,
        critDmg,
        anomalyProficiency: Math.round(anomalyProficiency),
        pen: Math.round(stats.PenDelta || 0),
        penRatio,
        energyRegen,
        energyRegenPercent: 0,
        sheerForce: 0
      };
    }
    const rarity = rawAgent.rank >= 4 ? "S" : "A";
    const specialty = rawAgent.type;
    const baseHP = rarity === "S" ? 8e3 : 7e3;
    const baseATK = rarity === "S" ? 3200 : 2800;
    const baseDEF = rarity === "S" ? 650 : 580;
    return {
      hp: baseHP,
      hppercent: 0,
      atk: baseATK,
      atkpercent: 0,
      def: baseDEF,
      defpercent: 0,
      impact: this.getDefaultImpact(specialty),
      impactpercent: 0,
      flatImpact: 0,
      anomalyMastery: this.getDefaultAnomalyMastery(specialty),
      anomalyMasteryPercent: 0,
      critRate: 5,
      critDmg: 50,
      anomalyProficiency: 0,
      pen: 0,
      penRatio: 0,
      energyRegen: 1.2,
      energyRegenPercent: 0,
      sheerForce: 0
    };
  }
  /**
   * Normalize agent name to match icon filename format
   * Examples:
   * - "Zhu Yuan" -> "ZhuYuan"
   * - "Qingyi" -> "QingYi"
   * - "Soldier 11" -> "Soldier11"
   * - "Astra Yao" -> "AstraYao"
   * - "Yixuan" -> "YiXuan"
   * - "Pan Yinhu" -> "PanYinhu"
   * - "Ye Shunguang" -> "YeShunguang"
   * - "Ju Fufu" -> "JuFufu"
   * - "Soldier 0 - Anby" -> "Soldier0Anby"
   * - "Orphie & Magus" -> "Orphie"
   * - "Seed" -> "SEED"
   */
  normalizeAgentNameForIcon(name) {
    const specialCases = {
      "Qingyi": "QingYi",
      "Yixuan": "YiXuan",
      "Seed": "SEED",
      "Orphie & Magus": "Orphie"
    };
    const specialKey = Object.keys(specialCases).find((key) => key.toLowerCase() === name.toLowerCase());
    if (specialKey) {
      return specialCases[specialKey];
    }
    return name.replace(/\s*&\s*.*$/, "").replace(/\s+/g, "").replace(/-/g, "");
  }
  /**
   * Get default Impact based on specialty
   */
  getDefaultImpact(type) {
    if (type === 2) return 120;
    if (type === 1) return 96;
    return 88;
  }
  /**
   * Get default Anomaly Mastery based on specialty
   */
  getDefaultAnomalyMastery(type) {
    if (type === 3 || type === 6) return 115;
    return 92;
  }
  /**
   * Transform raw W-Engines JSON to WEngine[] format
   */
  transformWEngines(rawData) {
    const wEngines = [];
    for (const [id, rawWEngine] of Object.entries(rawData)) {
      try {
        const wEngine = this.transformSingleWEngine(id, rawWEngine);
        if (wEngine) {
          wEngines.push(wEngine);
        }
      } catch (error) {
        console.warn(`Failed to transform W-Engine ${id}:`, error);
      }
    }
    return wEngines;
  }
  /**
   * Transform a single raw W-Engine to WEngine format
   * Supports both old format (EN, type, rank) and new format (Name, WeaponType, Rarity, BaseProperty, RandProperty)
   */
  transformSingleWEngine(id, rawWEngine) {
    const isNewFormat = rawWEngine.Name && rawWEngine.WeaponType && rawWEngine.BaseProperty;
    if (isNewFormat) {
      return this.transformNewFormatWEngine(id, rawWEngine);
    }
    if (!rawWEngine.EN || !rawWEngine.type) {
      return null;
    }
    const rarity = rawWEngine.Rarity ? this.mappingService.getRarity(rawWEngine.Rarity) : this.mappingService.getRarity(rawWEngine.rank);
    let specialty;
    if (rawWEngine.WeaponType) {
      const weaponTypeObj = rawWEngine.WeaponType;
      const weaponTypeValue = Object.values(weaponTypeObj)[0];
      specialty = this.mappingService.getSpecialtyFromName(weaponTypeValue || "Attack");
    } else {
      specialty = this.mappingService.getSpecialty(rawWEngine.type);
    }
    const baseAtk = rawWEngine.BaseProperty?.Value || (rarity === "S" ? 713 : rarity === "A" ? 594 : 475);
    const baseStatType = (rawWEngine.BaseProperty?.Name || "").includes("DEF") ? "DEF" : "ATK";
    const randProp = rawWEngine.RandProperty || {};
    const subStatName = randProp.Name || "ATK";
    const format = randProp.Format || "";
    const isPercentageStat = format.includes("%");
    const subStatValue = isPercentageStat ? (randProp.Value || 0) / 100 : randProp.Value || 0;
    let subStatType = "ATK%";
    if (subStatName === "CRIT Rate") {
      subStatType = "CRIT_Rate";
    } else if (subStatName === "CRIT DMG") {
      subStatType = "CRIT_DMG";
    } else if (subStatName.includes("ATK")) {
      subStatType = "ATK%";
    } else if (subStatName.includes("DEF")) {
      subStatType = "DEF%";
    } else if (subStatName.includes("HP")) {
      subStatType = "HP%";
    } else if (subStatName.includes("Anomaly Mastery")) {
      subStatType = "Anomaly_Mastery";
    } else if (subStatName.includes("Anomaly Proficiency")) {
      subStatType = "Anomaly_Proficiency";
    } else if (subStatName.includes("Impact")) {
      subStatType = "Impact";
    } else if (subStatName.includes("Energy")) {
      subStatType = "Energy_Regen";
    } else if (subStatName.includes("PEN")) {
      subStatType = "PEN_Ratio";
    }
    const effectDesc = rawWEngine.Effect?.Desc || rawWEngine.desc || "No description available";
    const name = rawWEngine.Name || rawWEngine.EN || `W-Engine ${id}`;
    const refinementProperties = this.extractRefinementProperties(rawWEngine.Effect?.Properties || []);
    let icon;
    if (rawWEngine.Icon) {
      const iconFile = typeof rawWEngine.Icon === "string" ? rawWEngine.Icon : "";
      icon = iconFile.endsWith(".webp") ? `assets/data/images/wengines/${iconFile}` : `assets/data/images/wengines/${iconFile}.webp`;
    } else if (rawWEngine.icon) {
      icon = `assets/data/images/wengines/${rawWEngine.icon}.webp`;
    } else {
      const rarityLetter = rarity === "S" ? "S" : rarity === "A" ? "A" : "B";
      icon = `assets/data/images/wengines/Weapon_${rarityLetter}_${id}.webp`;
    }
    return {
      id,
      name,
      rarity,
      specialty,
      baseAtk,
      baseStatType,
      subStat: {
        type: subStatType,
        value: subStatValue
      },
      effect: {
        name: "Effect",
        description: effectDesc,
        properties: refinementProperties.length > 0 ? refinementProperties : void 0
      },
      icon
    };
  }
  /**
   * Transform new format W-Engine (from weapon/{id}.json files)
   */
  transformNewFormatWEngine(id, raw) {
    const weaponTypeObj = raw.WeaponType || {};
    const weaponTypeKey = Object.keys(weaponTypeObj)[0];
    const weaponTypeValue = weaponTypeObj[weaponTypeKey];
    const rarity = this.mappingService.getRarity(raw.Rarity || 2);
    const specialty = this.mappingService.getSpecialtyFromName(weaponTypeValue || "Attack");
    const baseValue = raw.BaseProperty?.Value || 0;
    const level60 = raw.Level?.["60"];
    const rateMultiplier = level60 ? level60.Rate / 1e4 : 0;
    const baseAtk = Math.round(baseValue * (1 + rateMultiplier));
    const baseStatType = (raw.BaseProperty?.Name || "").includes("DEF") ? "DEF" : "ATK";
    const randProp = raw.RandProperty || {};
    const subStatName = randProp.Name || "ATK";
    const format = randProp.Format || "";
    const isPercentageStat = format.includes("%");
    const subStatValue = isPercentageStat ? (randProp.Value || 0) / 100 : randProp.Value || 0;
    let subStatType = "ATK%";
    if (subStatName === "CRIT Rate") {
      subStatType = "CRIT_Rate";
    } else if (subStatName === "CRIT DMG") {
      subStatType = "CRIT_DMG";
    } else if (subStatName.includes("ATK")) {
      subStatType = "ATK%";
    } else if (subStatName.includes("DEF")) {
      subStatType = "DEF%";
    } else if (subStatName.includes("HP")) {
      subStatType = "HP%";
    } else if (subStatName.includes("Anomaly Mastery")) {
      subStatType = "Anomaly_Mastery";
    } else if (subStatName.includes("Anomaly Proficiency")) {
      subStatType = "Anomaly_Proficiency";
    } else if (subStatName.includes("Impact")) {
      subStatType = "Impact";
    } else if (subStatName.includes("Energy")) {
      subStatType = "Energy_Regen";
    } else if (subStatName.includes("PEN")) {
      subStatType = "PEN_Ratio";
    }
    const talents = raw.Talents || {};
    const firstTalent = talents["1"] || {};
    const effectDesc = raw.Effect?.Desc || firstTalent.Desc || raw.Desc || "No description available";
    let icon;
    if (raw.Icon && typeof raw.Icon === "string") {
      const fileName = raw.Icon.split("/").pop()?.replace(".png", ".webp");
      icon = fileName ? `assets/data/images/wengines/${fileName}` : `assets/data/images/wengines/Weapon_${rarity}_${id}.webp`;
    } else {
      const rarityLetter = rarity === "S" ? "S" : rarity === "A" ? "A" : "B";
      icon = `assets/data/images/wengines/Weapon_${rarityLetter}_${id}.webp`;
    }
    let refinementProperties = [];
    if (raw.Effect?.Properties && Array.isArray(raw.Effect.Properties)) {
      refinementProperties = this.extractRefinementProperties(raw.Effect.Properties);
    } else {
      refinementProperties = this.extractRefinementPropertiesFromTalents();
    }
    return {
      id,
      name: raw.Name,
      rarity,
      specialty,
      baseAtk,
      baseStatType,
      subStat: {
        type: subStatType,
        value: subStatValue
      },
      effect: {
        name: firstTalent.Name || "Effect",
        description: effectDesc,
        properties: refinementProperties.length > 0 ? refinementProperties : void 0
      },
      signature: raw.CharacterId ? String(raw.CharacterId) : void 0,
      icon
    };
  }
  /**
   * Transform a single agent with enhanced stats from agents.json
   * Icon field is now included in agents.json, no need for separate character files
   */
  transformAgentWithDetailedStats(id, basicAgent) {
    let hasHPAscension = false;
    let hpAscensionPercent = 0;
    if (basicAgent.extra_ascension) {
      const level60Phase = basicAgent.extra_ascension.find((phase) => phase.max_level === 60);
      if (level60Phase && level60Phase.props) {
        const hpProp = level60Phase.props.find((prop) => prop.id === 11102);
        if (hpProp) {
          hasHPAscension = true;
          hpAscensionPercent = hpProp.value / 100;
        }
      }
    } else if (basicAgent.ExtraLevel) {
      const finalPhase = basicAgent.ExtraLevel["6"];
      if (finalPhase && finalPhase.Extra && finalPhase.Extra["11102"]) {
        hasHPAscension = true;
        hpAscensionPercent = finalPhase.Extra["11102"].Value / 100;
      }
    }
    const lvl60Stats = this.extractLevel60Stats(basicAgent, hasHPAscension, hpAscensionPercent);
    if (!lvl60Stats) {
      throw new Error(`Failed to extract stats for agent ${id}`);
    }
    const rarity = basicAgent.rarity || this.mappingService.getRarity(basicAgent.rank);
    const element = this.mappingService.getElement(basicAgent.element?.id || basicAgent.element);
    const specialty = this.mappingService.getSpecialty(basicAgent.specialty?.id || basicAgent.type);
    const agentName = basicAgent.name || basicAgent.EN || basicAgent.Name || "Unknown";
    let icon;
    if (basicAgent.Icon && !basicAgent.Icon.startsWith("IconRole")) {
      const iconFileName = basicAgent.Icon.endsWith(".webp") ? basicAgent.Icon : `${basicAgent.Icon}.webp`;
      icon = `assets/data/images/agents/${iconFileName}`;
    } else {
      const iconFileName = this.normalizeAgentNameForIcon(agentName);
      icon = `assets/data/images/agents/${iconFileName}.webp`;
    }
    const iconThumb = icon.replace("/images/agents/", "/images/agents/thumbs/").replace(/\.(png|jpg|jpeg)$/i, ".webp");
    const elementIcon = `assets/data/images/elements/Icon${element}.webp`;
    const specialElementIcon = getSpecialElementIcon(id);
    const specialtyIcon = `assets/data/images/roles/Icon${specialty === "Attack" ? "AttackType" : specialty}.webp`;
    const mindscapeEffects = this.extractMindscapeEffects(basicAgent.mindscape_cinemas || []);
    const agent = {
      id,
      name: basicAgent.name || basicAgent.EN || basicAgent.Name || "Unknown",
      rarity,
      element,
      specialty,
      lvl60Stats,
      icon,
      iconThumb,
      elementIcon,
      specialElementIcon,
      specialtyIcon,
      mindscapeEffects: mindscapeEffects.length > 0 ? mindscapeEffects : void 0,
      scoring: basicAgent.scoring,
      // Include scoring data (buffs, debuffs, dazeBonus)
      hasHPAscension: hasHPAscension ? true : void 0,
      hpAscensionPercent: hasHPAscension ? hpAscensionPercent : void 0
    };
    return agent;
  }
  /**
   * Extract mindscape effects from mindscape_cinemas array
   * Only includes mindscapes that provide stat bonuses matching BaseStats
   */
  extractMindscapeEffects(mindscapeCinemas) {
    if (!mindscapeCinemas || mindscapeCinemas.length === 0) {
      return [];
    }
    const effects = [];
    mindscapeCinemas.forEach((cinema) => {
      const statBonuses = this.parseMindscapeStatBonuses(cinema.description);
      if (statBonuses.length > 0) {
        effects.push({
          level: cinema.level,
          name: cinema.name,
          description: cinema.description,
          statBonuses
        });
      }
    });
    return effects;
  }
  /**
   * Parse mindscape description to extract stat bonuses
   * Only extracts bonuses that match BaseStats model
   */
  parseMindscapeStatBonuses(description) {
    const bonuses = [];
    const patterns = [
      { regex: /ATK increases by (\d+(?:\.\d+)?)%/i, type: "ATK%", conditional: false },
      { regex: /HP (?:increases|is increased) by (\d+(?:\.\d+)?)%/i, type: "HP%", conditional: false },
      { regex: /Max HP increases by (\d+(?:\.\d+)?)%/i, type: "HP%", conditional: false },
      { regex: /DEF increases by (\d+(?:\.\d+)?)%/i, type: "DEF%", conditional: false },
      { regex: /CRIT Rate increases by (\d+(?:\.\d+)?)%/i, type: "CRIT_Rate", conditional: false },
      { regex: /CRIT DMG increases by (\d+(?:\.\d+)?)%/i, type: "CRIT_DMG", conditional: false },
      { regex: /PEN Ratio increases by (\d+(?:\.\d+)?)%/i, type: "PEN_Ratio", conditional: false },
      { regex: /Energy (?:Generation Rate|Regen) increases by (\d+(?:\.\d+)?)%/i, type: "Energy_Regen", conditional: false },
      { regex: /Anomaly Proficiency increases by (\d+)/i, type: "Anomaly_Proficiency", conditional: false },
      { regex: /Anomaly Mastery increases by (\d+)/i, type: "Anomaly_Mastery", conditional: false },
      { regex: /Impact increases by (\d+)/i, type: "Impact", conditional: false }
    ];
    patterns.forEach((pattern) => {
      const match = description.match(pattern.regex);
      if (match) {
        const value = parseFloat(match[1]);
        bonuses.push({
          type: pattern.type,
          value,
          conditional: pattern.conditional
        });
      }
    });
    return bonuses;
  }
  /**
   * Transform disc sets from equipment JSON files
   */
  transformDiscSets(rawData) {
    const discSets = [];
    for (const [id, rawSet] of Object.entries(rawData)) {
      try {
        const discSet = this.transformSingleDiscSet(id, rawSet);
        if (discSet) {
          discSets.push(discSet);
        }
      } catch (error) {
        console.warn(`Failed to transform disc set ${id}:`, error);
      }
    }
    return discSets;
  }
  /**
   * Transform a single disc set from equipment JSON
   */
  transformSingleDiscSet(id, raw) {
    if (!raw.Name) {
      return null;
    }
    const bonuses = [];
    if (raw.Desc2) {
      bonuses.push({
        pieces: 2,
        description: raw.Desc2
      });
    }
    if (raw.Desc4) {
      bonuses.push({
        pieces: 4,
        description: raw.Desc4
      });
    }
    let icon;
    const iconPath = raw.Icon || raw.Icon2;
    if (iconPath) {
      const fileName = iconPath.split("/").pop()?.replace(".png", ".webp");
      icon = `assets/data/images/discs/${fileName}`;
    }
    return {
      id,
      name: raw.Name,
      bonuses,
      icon
    };
  }
  /**
   * Extract refinement properties from Effect.Properties array
   * Properties format: { Name: "ATK", Overclock: { W1: 1000, W2: 1150, ... } }
   * Values are in basis points (1000 = 10%)
   */
  extractRefinementProperties(properties) {
    if (!properties || properties.length === 0) {
      return [];
    }
    return properties.map((prop) => {
      const name = prop.Name || "";
      const overclock = prop.Overclock || {};
      const format = prop.Format || "";
      let type = "ATK%";
      if (name === "CRIT Rate") {
        type = "CRIT_Rate";
      } else if (name === "CRIT DMG") {
        type = "CRIT_DMG";
      } else if (name.includes("Sheer Force")) {
        type = "Sheer Force";
      } else if (name.includes("ATK")) {
        type = "ATK%";
      } else if (name.includes("DEF")) {
        type = "DEF%";
      } else if (name.includes("HP")) {
        type = "HP%";
      } else if (name.includes("Anomaly Mastery")) {
        type = "Anomaly_Mastery";
      } else if (name.includes("Anomaly Proficiency")) {
        type = "Anomaly_Proficiency";
      } else if (name.includes("Impact")) {
        type = "Impact";
      } else if (name.includes("Energy")) {
        type = "Energy_Regen";
      } else if (name.includes("PEN")) {
        type = "PEN_Ratio";
      }
      const isPercentageStat = format.includes("%");
      const divisor = isPercentageStat ? 100 : 1;
      return {
        name,
        type,
        values: {
          W1: (overclock.W1 || 0) / divisor,
          W2: (overclock.W2 || 0) / divisor,
          W3: (overclock.W3 || 0) / divisor,
          W4: (overclock.W4 || 0) / divisor,
          W5: (overclock.W5 || 0) / divisor
        }
      };
    });
  }
  /**
   * Extract refinement properties from weapon/{id}.json Talents object
   * Note: Talents in weapon files don't have stat bonuses, they only have effect descriptions
   * The actual stat bonuses are in Effect.Properties from wengines.json
   * So this method returns empty array for weapon files
   */
  extractRefinementPropertiesFromTalents() {
    return [];
  }
};
DataTransformerService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], DataTransformerService);

// src/services/data-mapping.service.ts
var DataMappingService = class {
  /**
   * Map raw game element codes to Element types
   */
  elementMap = {
    200: "Physical",
    201: "Fire",
    202: "Ice",
    203: "Electric",
    204: "Wind",
    205: "Ether",
    206: "Lumen"
  };
  /**
   * Map raw game type codes to Specialty types
   * 1 = Attack, 2 = Stun, 3 = Anomaly, 4 = Support, 5 = Defense, 6 = Rupture, 7 = Armorer
   *
   * NOTE: 7 is an ASSUMED id for Armorer (Claret). The real game code is unknown
   * until Claret releases - verify and correct if it differs.
   */
  specialtyMap = {
    1: "Attack",
    2: "Stun",
    3: "Anomaly",
    4: "Support",
    5: "Defense",
    6: "Rupture",
    7: "Armorer"
  };
  /**
   * Map rank codes to rarity letters
   * 2 = B-rank, 3 = A-rank, 4+ = S-rank
   */
  rarityMap = {
    2: "B",
    3: "A",
    4: "S",
    5: "S"
  };
  /**
   * Get element from numeric code
   */
  getElement(code) {
    return this.elementMap[code] || "Physical";
  }
  /**
   * Get specialty from numeric code
   */
  getSpecialty(code) {
    return this.specialtyMap[code] || "Attack";
  }
  /**
   * Get specialty from string name (for weapon JSON format)
   */
  getSpecialtyFromName(name) {
    const nameMap = {
      "Attack": "Attack",
      "Stun": "Stun",
      "Anomaly": "Anomaly",
      "Support": "Support",
      "Defense": "Defense",
      "Rupture": "Rupture",
      "Armorer": "Armorer"
    };
    return nameMap[name] || "Attack";
  }
  /**
   * Get rarity from rank code
   */
  getRarity(rank) {
    return this.rarityMap[rank] || "A";
  }
  /**
   * Get W-Engine image path from weapon data
   * W-Engine icons follow the pattern: Weapon_{Rarity}_{ID}.webp
   * Example: Weapon_S_1021.webp, Weapon_A_1011.webp
   */
  getWEngineImagePath(icon) {
    return `assets/data/images/wengines/${icon}.webp`;
  }
  /**
   * Get disc set image path from equipment data
   * Disc icons are stored with set names like SuitWoodpeckerElectro.webp
   */
  getDiscSetImagePath(setName) {
    const formattedName = `Suit${setName.replace(/\s+/g, "")}`;
    return `assets/data/images/discs/${formattedName}.webp`;
  }
  /**
   * Get element icon path
   * Can accept a special element icon name (Frost, AuricInk, HonedEdge, GenesisFlare) or standard element
   */
  getElementIconPath(element) {
    if (typeof element === "string" && SPECIAL_ELEMENT_ICON_FILES[element]) {
      return `assets/data/images/elements/${SPECIAL_ELEMENT_ICON_FILES[element]}`;
    }
    const iconMap = {
      "Physical": "IconPhysical.webp",
      "Fire": "IconFire.webp",
      "Ice": "IconIce.webp",
      "Electric": "IconElectric.webp",
      "Wind": "IconWind.webp",
      "Ether": "IconEther.webp",
      "Lumen": "IconLumen.webp"
    };
    return `assets/data/images/elements/${iconMap[element]}`;
  }
  /**
   * Get specialty/role icon path
   */
  getSpecialtyIconPath(specialty) {
    const iconMap = {
      "Attack": "IconAttackType.webp",
      "Stun": "IconStun.webp",
      "Anomaly": "IconAnomaly.webp",
      "Support": "IconSupport.webp",
      "Defense": "IconDefense.webp",
      "Rupture": "IconRupture.webp",
      "Armorer": "IconArmorer.webp"
    };
    return `assets/data/images/roles/${iconMap[specialty]}`;
  }
  /**
   * Extract agent code name from agents.json data
   */
  getAgentCodeName(rawAgent) {
    return rawAgent.code || rawAgent.EN || "Unknown";
  }
  /**
   * Extract agent description from agents.json data
   */
  getAgentDescription(rawAgent) {
    return rawAgent.desc || "";
  }
};
DataMappingService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], DataMappingService);

// src/services/enka-api.service.ts
var import_rxjs6 = __toESM(require_cjs());
var import_operators = __toESM(require_operators());

// src/constants/main-stat-possibilities.ts
var MAIN_STAT_BY_SLOT = {
  Drive1: ["HP"],
  Drive2: ["ATK"],
  Drive3: ["DEF"],
  Drive4: ["HP%", "ATK%", "DEF%", "CRIT_Rate", "CRIT_DMG", "Anomaly_Proficiency"],
  Drive5: ["HP%", "ATK%", "DEF%", "Element_DMG", "PEN_Ratio"],
  Drive6: ["HP%", "ATK%", "DEF%", "Anomaly_Mastery", "Impact", "Energy_Regen"]
};
var DISC_MAIN_STAT_MAX = {
  Drive4: {
    "HP%": 30,
    "ATK%": 30,
    "DEF%": 48,
    "CRIT_Rate": 24,
    "CRIT_DMG": 48,
    "Anomaly_Proficiency": 92
  },
  Drive5: {
    "HP%": 30,
    "ATK%": 30,
    "DEF%": 48,
    "PEN_Ratio": 24,
    "Element_DMG": 30
  },
  Drive6: {
    "HP%": 30,
    "ATK%": 30,
    "DEF%": 48,
    "Anomaly_Mastery": 30,
    "Energy_Regen": 60,
    "Impact": 18
  }
};

// src/services/enka-api.service.ts
var MAIN_STAT_PROPERTY_MAP = {
  11101: "HP",
  // HP [Base]
  11102: "HP%",
  // HP%
  11103: "HP",
  // HP [Flat]
  12101: "ATK",
  // ATK [Base]
  12102: "ATK%",
  // ATK%
  12103: "ATK",
  // ATK [Flat]
  13101: "DEF",
  // Def [Base]
  13102: "DEF%",
  // Def%
  13103: "DEF",
  // Def [Flat]
  20101: "CRIT_Rate",
  // Crit Rate [Base]
  20103: "CRIT_Rate",
  // Crit Rate [Flat]
  21101: "CRIT_DMG",
  // Crit DMG [Base]
  21103: "CRIT_DMG",
  // Crit DMG [Flat]
  23101: "PEN_Ratio",
  // Pen Ratio [Base]
  23103: "PEN_Ratio",
  // Pen Ratio [Flat]
  30501: "Energy_Regen",
  // Energy Regen [Base]
  30502: "Energy_Regen",
  // Energy Regen%
  30503: "Energy_Regen",
  // Energy Regen [Flat]
  31201: "Anomaly_Proficiency",
  // Anomaly Proficiency [Base]
  31203: "Anomaly_Proficiency",
  // Anomaly Proficiency [Flat]
  31401: "Anomaly_Mastery",
  // Anomaly Mastery [Base]
  31402: "Anomaly_Mastery",
  // Anomaly Mastery%
  31403: "Anomaly_Mastery",
  // Anomaly Mastery [Flat]
  12201: "Impact",
  // Impact [Base]
  12202: "Impact",
  // Impact%
  // Element DMG stats
  31501: "Element_DMG",
  // Physical DMG Bonus [Base]
  31503: "Element_DMG",
  // Physical DMG Bonus [Flat]
  31601: "Element_DMG",
  // Fire DMG Bonus [Base]
  31603: "Element_DMG",
  // Fire DMG Bonus [Flat]
  31701: "Element_DMG",
  // Ice DMG Bonus [Base]
  31703: "Element_DMG",
  // Ice DMG Bonus [Flat]
  31801: "Element_DMG",
  // Electric DMG Bonus [Base]
  31803: "Element_DMG",
  // Electric DMG Bonus [Flat]
  // Wind element property IDs (v3.0) - Verified via Enka import for UID 1000016935 (Velina)
  32301: "Element_DMG",
  // Wind DMG Bonus [Base] - ASSUMED (following pattern, not yet observed)
  32303: "Element_DMG",
  // Wind DMG Bonus [Flat] - CONFIRMED (observed on Velina disc slot 5)
  31901: "Element_DMG",
  // Ether DMG Bonus [Base]
  31903: "Element_DMG"
  // Ether DMG Bonus [Flat]
};
var SUBSTAT_PROPERTY_MAP = {
  11103: "HP",
  // HP [Flat]
  11102: "HP%",
  // HP%
  12103: "ATK",
  // ATK [Flat]
  12102: "ATK%",
  // ATK%
  13103: "DEF",
  // Def [Flat]
  13102: "DEF%",
  // Def%
  20103: "CRIT_Rate",
  // Crit Rate [Flat]
  21103: "CRIT_DMG",
  // Crit DMG [Flat]
  23203: "PEN",
  // PEN [Flat]
  23103: "PEN",
  // Pen Ratio [Flat] - maps to PEN
  31203: "Anomaly_Proficiency",
  // Anomaly Proficiency [Flat]
  31403: "Anomaly_Mastery",
  // Anomaly Mastery [Flat]
  30503: "Energy_Regen",
  // Energy Regen [Flat] - Invalid but Enka may send it
  12202: "Impact"
  // Impact% - Invalid but Enka may send it
};
var DISC_SET_MAP = {
  31e3: "Woodpecker Electro",
  31100: "Puffer Electro",
  31200: "Shockstar Disco",
  31300: "Freedom Blues",
  31400: "Hormone Punk",
  31500: "Soul Rock",
  31600: "Swing Jazz",
  31800: "Chaos Jazz",
  31900: "Proto Punk",
  32200: "Inferno Metal",
  32300: "Chaotic Metal",
  32400: "Thunder Metal",
  32500: "Polar Metal",
  32600: "Fanged Metal",
  32700: "Branch & Blade Song",
  32800: "Astral Voice",
  32900: "Shadow Harmony",
  33e3: "Phaethon's Melody",
  33100: "Yunkui Tales",
  33200: "King of the Summit",
  33300: "Dawn's Bloom",
  33400: "Moonlight Lullaby",
  33500: "White Water Ballad",
  33600: "Shining Aria",
  33700: "Bunny in Wonderland",
  33800: "Notes From the Chained",
  33900: "Wuthering Salon",
  34e3: "The Sky Ablaze",
  34100: "Feathered Fate",
  34200: "Thorned Rose",
  34300: "Monument of the Star",
  34400: "Bloodwing Nocturne"
};
var EnkaApiService = class {
  constructor(http, dbService) {
    this.http = http;
    this.dbService = dbService;
  }
  http;
  dbService;
  // Cloudflare Worker proxy URL from environment (kept private, not committed to git)
  // Set this in src/environments/environment.local.ts (which is gitignored)
  CLOUDFLARE_WORKER = environment.enkaProxyUrl;
  /**
   * Build the request URL for the Enka import.
   *
   * All traffic goes through our own Cloudflare Worker. Public CORS proxies
   * were previously used as a fallback, but routing a player's profile
   * request through a third party meant an unrelated operator could log UIDs
   * or alter the response, so that path has been removed. If the Worker is not
   * configured the import fails with a clear error rather than silently
   * handing user data to someone else.
   */
  buildRequestUrl(uid) {
    if (!this.CLOUDFLARE_WORKER) {
      throw { status: 0, configurationMissing: true };
    }
    if (!EnkaApiService.UID_PATTERN.test(uid)) {
      throw { status: 400 };
    }
    return `${this.CLOUDFLARE_WORKER}?uid=${encodeURIComponent(uid)}&fresh=1`;
  }
  /**
   * Fetch player data from Enka Network API by UID
   * Uses Cloudflare Worker if configured, otherwise falls back to CORS proxies
   * OPTIMIZATION: Added retry logic with exponential backoff for rate limits
   */
  fetchPlayerData(uid) {
    let requestUrl;
    try {
      requestUrl = this.buildRequestUrl(uid);
    } catch (error) {
      return (0, import_rxjs6.throwError)(() => new Error(this.describeError(error)));
    }
    return this.http.get(requestUrl).pipe(
      // OPTIMIZATION: Retry on rate limit (429) with exponential backoff
      (0, import_operators.retryWhen)(
        (errors) => errors.pipe(
          (0, import_operators.mergeMap)((error, index) => {
            if (error.status === 429 && index < 3) {
              const delay = Math.pow(2, index) * 500;
              return (0, import_rxjs6.timer)(delay);
            }
            return (0, import_rxjs6.throwError)(() => error);
          })
        )
      ),
      // A public CORS proxy can answer 200 while carrying an error, so the
      // body has to be inspected before it is treated as a profile.
      (0, import_operators.map)((response) => this.assertUsableResponse(response)),
      (0, import_operators.switchMap)((response) => (0, import_rxjs6.from)(this.transformEnkaData(uid, response))),
      (0, import_operators.catchError)((error) => {
        console.error("Enka API error:", error);
        return (0, import_rxjs6.throwError)(() => new Error(this.describeError(error)));
      })
    );
  }
  /**
   * Guard against the import endpoint handing back something that is not a
   * profile.
   *
   * The Worker rejects non-JSON upstream responses, but a captive portal or an
   * intercepting proxy on the user's network can still answer 200 with an HTML
   * page, which Angular surfaces as a string rather than an object. Without
   * this check the failure would surface much later as a confusing transform
   * error.
   */
  assertUsableResponse(response) {
    if (!response || typeof response !== "object") {
      throw { status: 502, proxyFailure: true };
    }
    if (!("PlayerInfo" in response) || !response.PlayerInfo) {
      throw { status: 502, proxyFailure: true };
    }
    return response;
  }
  /**
   * Turn a failed request into a message that tells the user what actually
   * went wrong and what (if anything) they can do about it.
   *
   * The status codes below are the ones Enka documents for
   * /api/zzz/uid/{uid}, plus the codes our own Cloudflare Worker adds when it
   * cannot reach Enka at all. Keeping them distinct matters because the fixes
   * are completely different: a 404 is the user's problem to solve, a 424 is
   * miHoYo's, and a 502 is ours.
   */
  describeError(error) {
    if (error.configurationMissing) {
      return "Profile import is not configured for this deployment, so there is no import service to contact.";
    }
    switch (error.status) {
      case 0:
        return "Could not reach the import service. Check your internet connection, disable any ad blockers for this site, and try again.";
      case 400:
        return "That UID is not formatted correctly. A ZZZ UID is numbers only, usually 8-10 digits, shown in the bottom right of the in-game menu.";
      case 403:
        return "Enka Network refused the request. If this keeps happening, please report it so the import service can be updated.";
      case 404:
        return "UID not found. Make sure your profile is public in game settings or double check your UID.";
      case 424:
        return "Zenless Zone Zero is currently in maintenance, so the API cannot read your profile. Please try importing again once the API is back online.";
      case 429:
        return "the API is rate limiting us. We already retried 3 times - please wait a minute or two and try again.";
      case 500:
        return "API hit an internal error. This is usually temporary, so please try again in a few minutes.";
      case 502:
      case 503:
      case 504:
        return "The API is not responding right now. It may be down or restarting - please try again in a few minutes.";
    }
    if (typeof error.status === "number" && error.status >= 500) {
      return "The import service returned a server error. Please try again later.";
    }
    return "Failed to fetch data from provided UID. Please double check the UID and try again.";
  }
  /**
   * Transform Enka API response into app data models
   */
  async transformEnkaData(uid, data) {
    const builds = [];
    const discs = [];
    const unknownAgentIds = [];
    const avatarList = data.PlayerInfo?.ShowcaseDetail?.AvatarList || [];
    const [referenceAgents, referenceWEngines] = await Promise.all([
      this.dbService.getAllAgents(),
      this.dbService.getAllWEngines()
    ]);
    const agentsById = new Map(referenceAgents.map((a) => [a.id, a]));
    const wEnginesById = new Map(referenceWEngines.map((w) => [w.id, w]));
    for (const character of avatarList) {
      const agentId = character.Id.toString();
      const agent = agentsById.get(agentId);
      if (!agent) {
        console.warn(`Unknown agent ID from Enka: ${agentId}`);
        unknownAgentIds.push(agentId);
        continue;
      }
      let wEngine;
      let wEngineLevel;
      let wEngineRefinement = 1;
      if (character.Weapon) {
        const wEngineId = character.Weapon.Id.toString();
        wEngine = wEnginesById.get(wEngineId);
        if (!wEngine) {
          console.warn(`Unknown W-Engine ID from Enka: ${wEngineId}`);
        } else {
          wEngineLevel = character.Weapon.Level;
          wEngineRefinement = Math.max(1, Math.min(character.Weapon.UpgradeLevel || 1, 5));
        }
      }
      const characterDiscs = {};
      if (character.EquippedList) {
        for (const equipped of character.EquippedList) {
          const disc = this.transformDisc(equipped, agentId);
          if (disc) {
            characterDiscs[disc.slot] = disc;
            discs.push(disc);
          } else {
            console.warn(`  Failed to transform disc in slot ${equipped.Slot}`);
          }
        }
      } else {
        console.warn(`Character ${agentId} has no EquippedList!`);
      }
      const mindscapeLevel = character.TalentLevel || 0;
      builds.push({
        agentId,
        level: character.Level,
        mindscapeLevel,
        wEngine,
        wEngineLevel,
        wEngineRefinement,
        discs: characterDiscs
      });
    }
    const playerInfo = data.PlayerInfo?.SocialDetail?.ProfileDetail;
    return {
      uid,
      playerName: playerInfo?.Nickname || "Unknown",
      playerLevel: playerInfo?.Level || 0,
      builds,
      totalDiscs: discs.length,
      unknownAgentIds,
      showcaseCount: avatarList.length,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  /**
   * Transform Enka disc equipment to app Disc model
   */
  transformDisc(equipped, agentId) {
    const disc = equipped.Equipment;
    const slot = this.mapSlotToDiscSlot(equipped.Slot);
    if (!slot) {
      console.warn(`Invalid disc slot: ${equipped.Slot}`);
      return null;
    }
    const discIdStr = disc.Id.toString();
    const rarityDigit = parseInt(discIdStr[discIdStr.length - 2]);
    const suitIdStr = discIdStr.substring(0, discIdStr.length - 2) + "00";
    const setId = parseInt(suitIdStr);
    const setName = DISC_SET_MAP[setId] || `Unknown Set ${setId}`;
    const rarity = rarityDigit === 2 ? "B" : rarityDigit === 3 ? "A" : "S";
    const mainStatData = disc.MainPropertyList?.[0];
    if (!mainStatData) {
      console.warn(`Disc missing main stat`);
      return null;
    }
    const mainStatType = MAIN_STAT_PROPERTY_MAP[mainStatData.PropertyId];
    if (!mainStatType) {
      console.warn(`Unknown main stat property ID: ${mainStatData.PropertyId}`);
      return null;
    }
    let mainStatValue = 0;
    const slotNum = parseInt(slot.replace("Drive", ""));
    if (slotNum >= 1 && slotNum <= 3) {
      const fixedValues = {
        "Drive1": 2200,
        // HP
        "Drive2": 316,
        // ATK
        "Drive3": 184
        // DEF
      };
      mainStatValue = fixedValues[slot] || 0;
    } else if (slotNum >= 4 && slotNum <= 6) {
      const slotKey = slot;
      const maxValues = DISC_MAIN_STAT_MAX[slotKey];
      if (maxValues && maxValues[mainStatType] !== void 0) {
        mainStatValue = maxValues[mainStatType];
      }
    }
    const subStats = [];
    if (disc.RandomPropertyList) {
      for (const subStatData of disc.RandomPropertyList) {
        const subStatType = SUBSTAT_PROPERTY_MAP[subStatData.PropertyId];
        if (!subStatType) {
          console.warn(`Unknown substat property ID: ${subStatData.PropertyId}`);
          continue;
        }
        if (subStatType === "Impact" || subStatType === "Energy_Regen") {
          console.warn(`Ignoring invalid disc substat: ${subStatType} (property ID ${subStatData.PropertyId})`);
          continue;
        }
        const subStatValue = this.convertSubstatValue(
          subStatData.PropertyId,
          subStatData.PropertyValue,
          subStatData.PropertyLevel || 1
        );
        subStats.push({
          type: subStatType,
          // Safe cast after filtering
          value: subStatValue,
          rolls: subStatData.PropertyLevel || 1
        });
      }
    }
    return {
      uid: `enka-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      slot,
      set: setName,
      rarity,
      level: disc.Level,
      mainStat: {
        type: mainStatType,
        value: mainStatValue
      },
      subStats,
      equippedBy: agentId,
      lock: false
    };
  }
  /**
   * Map Enka slot number (1-6) to app DiscSlot
   */
  mapSlotToDiscSlot(slot) {
    const slotMap = {
      1: "Drive1",
      2: "Drive2",
      3: "Drive3",
      4: "Drive4",
      5: "Drive5",
      6: "Drive6"
    };
    return slotMap[slot] || null;
  }
  /**
   * Convert Enka substat value to app value format
   * Substats need to be multiplied by PropertyLevel (number of rolls)
   */
  convertSubstatValue(propertyId, value, propertyLevel) {
    const percentagePropertyIds = [
      11102,
      12102,
      13102,
      // HP%, ATK%, DEF%
      20103,
      // CRIT_Rate
      21103,
      // CRIT_DMG
      23103,
      // PEN_Ratio
      30502,
      30503,
      // Energy_Regen
      31402,
      31403,
      // Anomaly_Mastery
      12202
      // Impact%
    ];
    if (percentagePropertyIds.includes(propertyId)) {
      const result = value / 100 * propertyLevel;
      return Math.round(result * 10) / 10;
    }
    return Math.round(value * propertyLevel);
  }
};
/** A ZZZ UID is digits only. Mirrors the check the Worker enforces. */
__publicField(EnkaApiService, "UID_PATTERN", /^\d+$/);
EnkaApiService = __decorateClass([
  Injectable({
    providedIn: "root"
  })
], EnkaApiService);

// src/api.ts
var SLOTS = ["Drive1", "Drive2", "Drive3", "Drive4", "Drive5", "Drive6"];
var FIXED_MAIN = {
  Drive1: { type: "HP", value: 2200 },
  Drive2: { type: "ATK", value: 316 },
  Drive3: { type: "DEF", value: 184 }
};
var RANKS = {
  VH: { label: "X", color: "linear-gradient(120deg, #d7ff1e 0%, #ffe14d 45%, #ffb800 100%)" },
  PHT: { label: "S+", color: "#ff4d6d" },
  SSS: { label: "S", color: "#ffb800" },
  SS: { label: "A+", color: "#d68bff" },
  S: { label: "A", color: "#b85cff" },
  A: { label: "B", color: "#33a6ff" },
  B: { label: "C", color: "#45c9b5" },
  C: { label: "D", color: "#8c8c8c" },
  D: { label: "E", color: "#6e6e6e" },
  F: { label: "F", color: "#505050" }
};
RANKS["VOID HUNTER"] = RANKS.VH;
RANKS.PHAETHON = RANKS.PHT;
var RANK_ORDER = ["X", "S+", "S", "A+", "A", "B", "C", "D", "E", "F"];
function relabel(rating) {
  if (!rating) return rating;
  const m = RANKS[rating.grade];
  return m ? { grade: m.label, color: m.color, minPoints: rating.minPoints } : { grade: rating.grade, color: rating.color };
}
async function createEngine(loader2, opts = {}) {
  setLoader(loader2);
  for (const id of opts.extraEquipmentIds || []) if (!DISC_SET_EQUIPMENT_IDS.includes(id)) DISC_SET_EQUIPMENT_IDS.push(id);
  const http = new HttpClient(loader2);
  const discSetData = new DiscSetDataService(http);
  const skillParser = new SkillParserService(http);
  const scoring = new ScoringService(http, skillParser, discSetData);
  const statCalc = new StatCalculatorService(discSetData, http);
  statCalc.idempotentPercent = true;
  const transformer = new DataTransformerService(new DataMappingService());
  const agentsData = await loader2("assets/data/agents.json");
  const wEnginesIndex = await loader2("assets/data/wengines.json");
  const agentsIndex = {};
  if (Array.isArray(agentsData)) agentsData.forEach((a) => agentsIndex[String(a.id)] = a);
  else Object.assign(agentsIndex, agentsData);
  const provisional = await loader2("assets/data/provisional.json").catch(() => null);
  const provisionalAgents = /* @__PURE__ */ new Set();
  for (const [id, a] of Object.entries(provisional?.agents || {})) if (!agentsIndex[id]) {
    agentsIndex[id] = a;
    provisionalAgents.add(id);
  }
  const wIds = new Set(Object.values(wEnginesIndex || {}).map((w) => String(w?.Id ?? w?.id)));
  for (const [id, w] of Object.entries(provisional?.wengines || {})) if (!wIds.has(id)) wEnginesIndex[id] = w;
  const agents = Object.keys(agentsIndex).map((id) => {
    try {
      return transformer.transformAgentWithDetailedStats(id, agentsIndex[id]);
    } catch {
      return null;
    }
  }).filter(Boolean);
  const wEngines = Object.keys(wEnginesIndex).map((id) => {
    try {
      return transformer.transformWEngines({ [id]: wEnginesIndex[id] })[0];
    } catch {
      return null;
    }
  }).filter(Boolean);
  const agentsById = new Map(agents.map((a) => [String(a.id), a]));
  const wById = new Map(wEngines.map((w) => [String(w.id), w]));
  await Promise.all([
    scoring.loadAllData(),
    discSetData.loadDiscSetData(),
    statCalc.mindscapeDataPromise
  ]);
  const rawWeights = await loader2("assets/data/agent-stat-weights.json");
  const specOf = (a) => String(a?.specialty?.name || a?.specialty || "");
  const ROLE_OF = { Support: "Support", Defense: "Defense" };
  const SUB_STATS = ["HP%", "DEF%", "ATK%", "CRIT_Rate", "CRIT_DMG", "ATK", "HP", "DEF", "PEN", "Anomaly_Proficiency"];
  const GENERAL = {
    Support: { subs: { "ATK%": 1.42, ATK: 0.5, CRIT_Rate: 0.5, CRIT_DMG: 0.5, PEN: 0.17 }, mains: { Drive4: ["ATK%"], Drive5: ["ATK%"], Drive6: ["Energy_Regen", "ATK%"] } },
    Defense: { subs: { "DEF%": 1.42, DEF: 0.5, "ATK%": 0.67, CRIT_Rate: 0.5, CRIT_DMG: 0.5, PEN: 0.17 }, mains: { Drive4: ["DEF%", "ATK%"], Drive5: ["DEF%", "ATK%"], Drive6: ["Impact", "DEF%", "Energy_Regen"] } }
  };
  function roleWeights(role, mains, subs) {
    const sub = (main) => Object.fromEntries(SUB_STATS.map((k) => [k, k === main ? 0 : subs[k] || 0]));
    const cw = { Drive1: { HP: { mainStatPoints: 3, substatWeights: sub("HP") } }, Drive2: { ATK: { mainStatPoints: 3, substatWeights: sub("ATK") } }, Drive3: { DEF: { mainStatPoints: 3, substatWeights: sub("DEF") } } };
    for (const slot of ["Drive4", "Drive5", "Drive6"]) {
      cw[slot] = {};
      for (const m of mains[slot]?.length ? mains[slot] : GENERAL[role].mains[slot]) cw[slot][m] = { mainStatPoints: 3, substatWeights: sub(m) };
    }
    return cw;
  }
  function applyRole(agentId, role, cw, breakpoints) {
    scoring.setRoleProfile(agentId, role, cw, breakpoints);
    if (rawWeights?.agents) {
      const a = rawWeights.agents[agentId] || (rawWeights.agents[agentId] = { builds: {} });
      a.builds = { ...a.builds || {}, [role]: { contextualWeights: cw } };
    }
  }
  for (const a of agents) {
    const role = ROLE_OF[specOf(a)];
    if (role) applyRole(String(a.id), role, roleWeights(role, {}, GENERAL[role].subs), null);
  }
  const provisionalProfiles = /* @__PURE__ */ new Set();
  const provisionalAvg = /* @__PURE__ */ new Map();
  function averageProfile(spec, type) {
    const peers = agents.filter((a) => specOf(a) === spec && rawWeights?.agents?.[String(a.id)]?.builds?.[type]?.contextualWeights).map((a) => rawWeights.agents[String(a.id)].builds[type].contextualWeights);
    const pool = peers.length ? peers : agents.map((a) => rawWeights?.agents?.[String(a.id)]?.builds?.[type]?.contextualWeights).filter(Boolean);
    if (!pool.length) return null;
    const cw = {};
    for (const slot of ["Drive1", "Drive2", "Drive3", "Drive4", "Drive5", "Drive6"]) {
      const mains = /* @__PURE__ */ new Map();
      for (const p of pool) for (const [m, v] of Object.entries(p[slot] || {})) {
        if (!mains.has(m)) mains.set(m, []);
        mains.get(m).push(v);
      }
      cw[slot] = {};
      for (const [m, list] of mains) {
        if (list.length * 2 < pool.length && slot !== "Drive1" && slot !== "Drive2" && slot !== "Drive3") continue;
        const subs = {};
        for (const v of list) for (const [k, w] of Object.entries(v.substatWeights || {})) subs[k] = (subs[k] || 0) + (Number(w) || 0) / list.length;
        for (const k of Object.keys(subs)) subs[k] = Math.round(subs[k] * 100) / 100;
        cw[slot][m] = { mainStatPoints: Math.round(list.reduce((n, v) => n + (Number(v.mainStatPoints) || 0), 0) / list.length), substatWeights: subs };
      }
    }
    return cw;
  }
  for (const a of agents) {
    const id = String(a.id), spec = specOf(a);
    if (ROLE_OF[spec] || rawWeights?.agents?.[id]?.builds?.CRIT || rawWeights?.agents?.[id]?.builds?.Anomaly) continue;
    const type = spec === "Anomaly" ? "Anomaly" : "CRIT";
    const cw = averageProfile(spec, type);
    if (!cw) continue;
    provisionalAvg.set(id, cw);
    scoring.setRoleProfile(id, type, cw, null);
    if (rawWeights?.agents) rawWeights.agents[id] = { ...rawWeights.agents[id] || {}, builds: { ...rawWeights.agents[id]?.builds || {}, [type]: { contextualWeights: cw } } };
    provisionalProfiles.add(id);
  }
  const bpAll = scoring.agentBreakpoints || {};
  const base60 = (id) => agentsIndex[id]?.lvl60_stats || {};
  const BASE_KEY = { hp: "HpMax", atk: "Attack", def: "Defence" };
  for (const a of agents) {
    const id = String(a.id);
    if (bpAll[id]) continue;
    const peers = agents.filter((p) => specOf(p) === specOf(a) && bpAll[String(p.id)]?.breakpoints).map((p) => String(p.id));
    if (!peers.length) continue;
    const bp = {};
    for (const key of Object.keys(bpAll[peers[0]].breakpoints)) {
      const own = BASE_KEY[key] ? Number(base60(id)[BASE_KEY[key]]) || 0 : 0;
      const avg = (f) => {
        const vals = peers.map((pid) => {
          const v = Number(bpAll[pid].breakpoints[key]?.[f]) || 0;
          const b = BASE_KEY[key] ? Number(base60(pid)[BASE_KEY[key]]) || 0 : 0;
          return BASE_KEY[key] && own && b ? v / b * own : v;
        });
        return Math.round(vals.reduce((n, v) => n + v, 0) / vals.length);
      };
      bp[key] = { min: avg("min"), optimal: avg("optimal") };
    }
    const sw = {};
    for (const pid of peers) for (const [k, w] of Object.entries(bpAll[pid].statWeights || {})) sw[k] = (sw[k] || 0) + (Number(w) || 0) / peers.length;
    const priority = Object.entries(sw).sort((x, y) => y[1] - x[1]).map(([k]) => k);
    bpAll[id] = { name: a.name, breakpoints: bp, priorityStats: priority, statWeights: sw, provisional: true };
    if (!provisionalAgents.has(id)) provisionalProfiles.add(id);
  }
  const roleGuided = /* @__PURE__ */ new Set();
  const rolePlans = /* @__PURE__ */ new Map();
  function planFitsRole(guide) {
    const name = String(guide?.name || "");
    if (/support|apoyo|soporte|defen[cs]|tank|stun|サポ|辅助|支援|防護|防护/i.test(name)) return true;
    if (/\b(dps|anomaly|anomal[ií]a|damage|dmg|da[ñn]o|attacker|atacante|carry)\b|アノマリー|異常|异常|输出|輸出|アタッカー/i.test(name)) return false;
    const d6 = ((guide?.mains || []).find((m) => m?.slot === "Drive6")?.wanted || []).filter((x) => typeof x === "string");
    if (d6.length && d6.every((x) => x === "Anomaly_Mastery")) return false;
    return true;
  }
  function setRoleGuide(agentId, guide) {
    agentId = String(agentId);
    const agent = agentsById.get(agentId);
    const role = agent && ROLE_OF[specOf(agent)];
    if (!role) return false;
    const general = () => {
      applyRole(agentId, role, roleWeights(role, {}, GENERAL[role].subs), null);
      roleGuided.delete(agentId);
    };
    if (!guide) {
      general();
      rolePlans.delete(agentId);
      return true;
    }
    const planName = typeof guide.name === "string" && guide.name.trim() ? guide.name.trim().slice(0, 80) : null;
    if (!planFitsRole(guide)) {
      general();
      rolePlans.set(agentId, { name: planName, used: false });
      return false;
    }
    rolePlans.set(agentId, { name: planName, used: true });
    const mains = guideMains(guide);
    const subs = guideSubs(guide);
    if (!Object.keys(subs).length) Object.assign(subs, GENERAL[role].subs);
    applyRole(agentId, role, roleWeights(role, mains, subs), guideBreakpoints(agentId, guide, mains, subs));
    roleGuided.add(agentId);
    return true;
  }
  function guideMains(guide) {
    const mains = {};
    for (const m of guide?.mains || []) if (["Drive4", "Drive5", "Drive6"].includes(m?.slot)) mains[m.slot] = (m.wanted || []).filter((x) => typeof x === "string");
    return mains;
  }
  function guideSubs(guide) {
    const order = [1.42, 1, 0.67, 0.5, 0.33, 0.25];
    const subs = {};
    (guide?.subs || []).filter((x) => SUB_STATS.includes(x)).forEach((x, i) => {
      subs[x] = order[i] ?? 0.25;
    });
    for (const [pct, flat] of [["ATK%", "ATK"], ["HP%", "HP"], ["DEF%", "DEF"]]) if (subs[pct] && !subs[flat]) subs[flat] = Math.round(subs[pct] * 0.35 * 100) / 100;
    return subs;
  }
  function guideBreakpoints(agentId, guide, mains, subs) {
    const base = scoring.getAgentBreakpoints(agentId);
    if (!base || !(guide?.targets || []).length) return null;
    const bp = JSON.parse(JSON.stringify(base));
    for (const t of guide.targets) {
      if (!t || !(t.key in bp.breakpoints) || !(Number(t.goal) > 0)) continue;
      const goal = Number(t.goal);
      bp.breakpoints[t.key] = { min: Math.round(goal * 0.85 * 100) / 100, optimal: goal };
    }
    bp.priorityStats = [.../* @__PURE__ */ new Set([...Object.values(mains).flat(), ...Object.keys(subs).filter((k) => subs[k] >= 0.5)])];
    return bp;
  }
  const planInfo = /* @__PURE__ */ new Map();
  const provisionalByPlan = /* @__PURE__ */ new Map();
  function setPlan(agentId, guide) {
    agentId = String(agentId);
    const agent = agentsById.get(agentId);
    if (!agent || ROLE_OF[specOf(agent)]) return false;
    const subs = guideSubs(guide);
    const own = rawWeights?.agents?.[agentId]?.builds || {};
    const mainType = Object.keys(own).find((k) => k !== "Plan");
    if (!guide || !Object.keys(subs).length || !mainType) {
      scoring.removeProfile(agentId, "Plan");
      if (rawWeights?.agents?.[agentId]?.builds?.Plan) delete rawWeights.agents[agentId].builds.Plan;
      planInfo.delete(agentId);
      if (provisionalByPlan.has(agentId) && provisionalAvg.has(agentId)) {
        applyRole(agentId, mainType || "CRIT", provisionalAvg.get(agentId), null);
        provisionalByPlan.delete(agentId);
      }
      return false;
    }
    const mains = guideMains(guide);
    const sub = (main) => Object.fromEntries(SUB_STATS.map((k) => [k, k === main ? 0 : subs[k] || 0]));
    const base = provisionalAvg.get(agentId) || own[mainType]?.contextualWeights || {};
    const cw = { Drive1: { HP: { mainStatPoints: 3, substatWeights: sub("HP") } }, Drive2: { ATK: { mainStatPoints: 3, substatWeights: sub("ATK") } }, Drive3: { DEF: { mainStatPoints: 3, substatWeights: sub("DEF") } } };
    for (const slot of ["Drive4", "Drive5", "Drive6"]) {
      cw[slot] = {};
      if (mains[slot]?.length) for (const m of mains[slot]) cw[slot][m] = { mainStatPoints: 3, substatWeights: sub(m) };
      else for (const [m, v] of Object.entries(base[slot] || {})) cw[slot][m] = { mainStatPoints: v.mainStatPoints, substatWeights: sub(m) };
    }
    const name = typeof guide.name === "string" && guide.name.trim() ? guide.name.trim().slice(0, 80) : null;
    applyRole(agentId, "Plan", cw, guideBreakpoints(agentId, guide, mains, subs));
    planInfo.set(agentId, name);
    if (provisionalAvg.has(agentId)) {
      applyRole(agentId, mainType, cw, null);
      provisionalByPlan.set(agentId, name);
    }
    return true;
  }
  function profileFor(agent, preferred) {
    const builds = rawWeights?.agents?.[String(agent.id)]?.builds || {};
    if (preferred && preferred in builds) return { profile: preferred, why: "picked" };
    const role = ROLE_OF[specOf(agent)];
    if (role && builds[role]) return { profile: role, why: "role" };
    return { profile: preferred, why: Object.keys(builds).filter((k) => k !== "Plan").length > 1 ? "discs" : "only" };
  }
  const db = new DbService();
  db.agents = agents;
  db.wengines = wEngines;
  const enka = new EnkaApiService(http, db);
  function slotAdvice(agentId, buildType, slot, currentMain) {
    const builds = rawWeights?.agents?.[agentId]?.builds || {};
    const b = builds[buildType || ""] || builds[Object.keys(builds)[0]];
    const ctx = b?.contextualWeights?.[slot] || {};
    const mains = Object.entries(ctx).map(([stat, v]) => ({ stat, points: v?.mainStatPoints ?? 0, sub: v?.substatWeights || {} })).sort((a, b2) => b2.points - a.points);
    const best = mains[0];
    const idealMains = mains.filter((m) => best && m.points === best.points).map((m) => m.stat);
    const ref = currentMain && idealMains.includes(currentMain) && mains.find((m) => m.stat === currentMain) || best;
    const subs = ref ? Object.entries(ref.sub).filter(([s, w]) => w > 0 && s !== ref.stat).sort((a, b2) => b2[1] - a[1]).map(([stat, weight]) => ({ stat, weight })) : [];
    return { idealMains, mainPoints: Object.fromEntries(mains.map((m) => [m.stat, m.points])), substats: subs };
  }
  function resolve(input) {
    const agent = agentsById.get(String(input.agentId));
    if (!agent) throw new Error(`Agente desconocido: ${input.agentId}`);
    const wEngine = input.wEngineId ? wById.get(String(input.wEngineId)) || null : null;
    const discs = {};
    for (const s of SLOTS) if (input.discs?.[s]) discs[s] = input.discs[s];
    return { agent, wEngine, level: input.level ?? 60, ms: input.mindscapeLevel ?? 0, ref: Math.max(1, Math.min(5, input.wEngineRefinement ?? 1)), discs };
  }
  const MENU_CONVERSIONS = { "1601": ["CRITRateBonus"] };
  const BUFF_STAT = { CRITRateBonus: "critRate", CRITDMGBonus: "critDmg" };
  function addMenuConversions(agent, st) {
    const types = MENU_CONVERSIONS[String(agent.id)];
    if (!types) return st;
    for (const b of agent.scoring?.buffs || []) {
      const key = BUFF_STAT[b.type];
      if (!b.condition || !key || !types.includes(b.type)) continue;
      let v = Math.max(0, (st[b.condition.sourceStat] ?? 0) - b.condition.threshold) * b.condition.ratio;
      if (b.condition.cap !== void 0) v = Math.min(v, b.condition.cap);
      st[key] = (st[key] ?? 0) + v;
    }
    return st;
  }
  function statsWith(input, f = {}) {
    const x = resolve(input);
    statCalc.clearCache();
    try {
      const st = statCalc.calculateFinalStats(x.agent, x.level, x.wEngine, x.discs, x.ms, x.ref, !!f.wengine, !!f.mindscape, !!f.passives, {}, true, !!f.fourPiece);
      return f.passives ? st : addMenuConversions(x.agent, { ...st });
    } finally {
      statCalc.clearCache();
    }
  }
  const STAT_KEYS = ["hp", "atk", "def", "impact", "critRate", "critDmg", "anomalyMastery", "anomalyProficiency", "pen", "penRatio", "energyRegen", "sheerForce"];
  function battleParts(input) {
    const x = resolve(input);
    const screen = statsWith(input, {});
    const delta = (f) => {
      const st = statsWith(input, f);
      const out = {};
      for (const k of STAT_KEYS) {
        const d = Math.round(((st[k] ?? 0) - (screen[k] ?? 0)) * 10) / 10;
        if (Math.abs(d) >= 0.1) out[k] = d;
      }
      return out;
    };
    const sets = {};
    for (const d of Object.values(x.discs)) if (d?.set) sets[d.set] = (sets[d.set] || 0) + 1;
    const w = x.wEngine;
    const wReason = !w ? "none" : w.specialty !== x.agent.specialty ? "specialty" : !w.effect?.properties?.length ? "noStats" : null;
    return {
      wengine: { applies: !wReason, reason: wReason, name: w?.name || null, refinement: x.ref, delta: wReason ? {} : delta({ wengine: true }) },
      mindscape: { applies: x.ms > 0, level: x.ms, delta: x.ms > 0 ? delta({ mindscape: true }) : {} },
      passives: { applies: !!x.agent.scoring?.buffs?.length, delta: delta({ passives: true }) },
      fourPiece: { applies: Object.values(sets).some((n) => n >= 4), sets: Object.entries(sets).filter(([, n]) => n >= 4).map(([n]) => n), delta: delta({ fourPiece: true }) }
    };
  }
  function evaluate(input) {
    const agent = agentsById.get(String(input.agentId));
    if (!agent) throw new Error(`Agente desconocido: ${input.agentId}`);
    const wEngine = input.wEngineId ? wById.get(String(input.wEngineId)) || null : null;
    const level = input.level ?? 60;
    const ms = input.mindscapeLevel ?? 0;
    const ref = Math.max(1, Math.min(5, input.wEngineRefinement ?? 1));
    const discs = {};
    for (const s of SLOTS) if (input.discs?.[s]) discs[s] = input.discs[s];
    const discArr = Object.values(discs);
    statCalc.clearCache();
    const stats = statCalc.calculateFinalStats(agent, level, wEngine, discs, ms, ref, true, true, true, {}, true, true);
    const screenStats = statsWith(input, {});
    const { profile, why: profileWhy } = profileFor(agent, input.preferredBuildType);
    const composite = scoring.calculateCompositeBuildScore(
      agent.id,
      stats,
      discArr,
      wEngine || void 0,
      ref,
      ms,
      agent.name,
      agent.specialty,
      agent.element,
      level,
      void 0,
      void 0,
      void 0,
      profile
    );
    const buildType = discArr.length ? scoring.resolveBuildType(discArr, agent.id, profile) : void 0;
    const discScores = {};
    for (const s of SLOTS) {
      if (!discs[s]) {
        discScores[s] = null;
        continue;
      }
      const r = scoring.calculateDiscScore(discs[s], agent.id, buildType);
      discScores[s] = { score: r.score, rating: relabel(r.rating), breakdown: r.breakdown };
    }
    let feedback = [];
    try {
      feedback = scoring.generateBuildFeedback(
        agent.id,
        stats,
        discs,
        !!wEngine,
        !!wEngine && wEngine.specialty === agent.specialty,
        void 0,
        profile,
        agent.specialty
      );
    } catch {
      feedback = [];
    }
    const upgrades = SLOTS.map((slot) => {
      const d = discs[slot];
      const advice = slotAdvice(agent.id, buildType, slot, d?.mainStat?.type);
      const sc = discScores[slot];
      const mainOk = !d || ["Drive1", "Drive2", "Drive3"].includes(slot) || advice.idealMains.includes(d.mainStat.type);
      const have = new Set((d?.subStats || []).map((x) => x.type));
      const dead = (d?.subStats || []).filter((x) => !advice.substats.some((a) => a.stat === x.type)).map((x) => x.type);
      const useful = advice.substats.filter((a) => a.weight >= 0.5).slice(0, 4).map((a) => a.stat);
      return {
        slot,
        missing: !d,
        score: sc?.score ?? 0,
        grade: sc?.rating?.grade ?? "\u2014",
        mainOk,
        currentMain: d?.mainStat?.type,
        idealMains: advice.idealMains,
        wantedSubs: useful,
        missingSubs: useful.filter((s) => !have.has(s)),
        deadSubs: dead
      };
    }).sort((a, b) => (a.missing === b.missing ? 0 : a.missing ? -1 : 1) || (a.mainOk === b.mainOk ? 0 : a.mainOk ? 1 : -1) || a.score - b.score);
    if (composite?.rating) composite.rating = relabel(composite.rating);
    return {
      agent: pickAgent(agent),
      wEngine: wEngine ? pickW(wEngine) : null,
      level,
      mindscapeLevel: ms,
      wEngineRefinement: ref,
      buildType,
      availableBuildTypes: scoring.getAvailableBuildTypes(agent.id),
      roleGuided: roleGuided.has(String(agent.id)),
      supportGuided: roleGuided.has(String(agent.id)),
      rolePlan: rolePlans.get(String(agent.id)) || null,
      profileWhy,
      // 'data': the agent is not in the game data yet (provisional stats); 'profile': it is, but without its own weights.
      provisional: provisionalAgents.has(String(agent.id)) ? "data" : provisionalProfiles.has(String(agent.id)) ? "profile" : null,
      provisionalPlan: provisionalByPlan.has(String(agent.id)) ? provisionalByPlan.get(String(agent.id)) || "" : null,
      plan: planInfo.has(String(agent.id)) ? { name: planInfo.get(String(agent.id)) || null } : null,
      stats,
      screenStats,
      composite,
      discScores,
      feedback,
      upgrades,
      discs,
      preferredBuildType: input.preferredBuildType || null
    };
  }
  const pickAgent = (a) => ({ id: String(a.id), name: a.name, element: a.element, specialty: a.specialty, rarity: a.rarity, icon: a.icon, elementIcon: a.elementIcon, specialtyIcon: a.specialtyIcon, faction: a.faction });
  const pickW = (w) => ({ id: String(w.id), name: w.name, rarity: w.rarity, specialty: w.specialty, icon: w.icon });
  return {
    version: await loader2("upstream-version").catch(() => null) || null,
    agents: agents.map(pickAgent).sort((a, b) => a.name.localeCompare(b.name)),
    wEngines: wEngines.map(pickW).sort((a, b) => a.name.localeCompare(b.name)),
    discSetNames: Object.keys(discSetData.getDiscSetEquipmentData()).sort(),
    discSetIcons: Object.fromEntries(Object.entries(discSetData.getDiscSetEquipmentData()).map(([name, d]) => [
      name,
      d?.Icon ? `assets/data/images/discs/${String(d.Icon).split("/").pop().replace(/\.png$/i, ".webp")}` : null
    ])),
    rankOrder: RANK_ORDER,
    constants: { SLOTS, FIXED_MAIN, SUBSTAT_ROLL_VALUES, DISC_MAIN_STAT_MAX, MAIN_STAT_BY_SLOT, BUILD_SCORE_WEIGHTS, DISC_RATING_THRESHOLDS, BUILD_RATING_THRESHOLDS },
    /** Raw Enka /api/zzz/uid response -> builds (upstream parser, unchanged). */
    async parseEnka(uid, json) {
      const res = await enka.transformEnkaData(uid, json);
      res.builds = res.builds.map((b) => ({
        agentId: b.agentId,
        level: b.level,
        mindscapeLevel: b.mindscapeLevel,
        wEngineId: b.wEngine ? String(b.wEngine.id) : null,
        wEngineRefinement: b.wEngineRefinement,
        discs: b.discs
      }));
      return res;
    },
    evaluate,
    statsWith,
    battleParts,
    setRoleGuide,
    setPlan,
    setSupportGuide: setRoleGuide,
    slotAdvice
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FIXED_MAIN,
  RANK_ORDER,
  SLOTS,
  createEngine
});
