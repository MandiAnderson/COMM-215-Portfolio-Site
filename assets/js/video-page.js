/*
	Lens by HTML5 UP
	html5up.net | @ajlkn
	Free for personal and commercial use under the CCA 3.0 license (html5up.net/license)
*/

var main = (function($) {

	function getMediaInfo(rawUrl, dataType) {
		var url = (rawUrl || '').trim();
		if (!url) return { kind: 'none', src: '' };

		var watchMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
		if (watchMatch) {
			return {
				kind: 'youtube',
				src: 'https://www.youtube.com/embed/' + watchMatch[1] + '?rel=0'
			};
		}

		if (/youtube\.com\/embed\//i.test(url)) {
			return {
				kind: 'youtube',
				src: url
			};
		}

		if (dataType === 'embed' || /\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
			return {
				kind: 'video',
				src: url
			};
		}

		return {
			kind: 'image',
			src: url
		};
	}

	var _ = {

		settings: {
			preload: false,
			slideDuration: 500,
			layoutDuration: 750,
			thumbnailsPerRow: 2,
			mainSide: 'right'
		},

		$window: null,
		$body: null,
		$main: null,
		$thumbnails: null,
		$viewer: null,
		$toggle: null,
		$navNext: null,
		$navPrevious: null,
		slides: [],
		current: null,
		locked: false,

		keys: {
			27: function() { _.toggle(); },
			38: function() { _.up(); },
			40: function() { _.down(); },
			32: function() { _.next(); },
			39: function() { _.next(); },
			37: function() { _.previous(); }
		},

		initProperties: function() {
			_.$window = $(window);
			_.$body = $('body');
			_.$thumbnails = $('#thumbnails');

			if ($('#viewer').length) {
				_.$viewer = $('#viewer');
				if (!_.$viewer.find('> .inner').length) {
					_.$viewer.prepend(
						'<div class="inner">' +
							'<div class="nav-next"></div>' +
							'<div class="nav-previous"></div>' +
							'<div class="toggle"></div>' +
						'</div>'
					);
				}
			} else {
				_.$viewer = $(
					'<div id="viewer">' +
						'<div class="inner">' +
							'<div class="nav-next"></div>' +
							'<div class="nav-previous"></div>' +
							'<div class="toggle"></div>' +
						'</div>' +
					'</div>'
				).appendTo(_.$body);
			}

			_.$navNext = _.$viewer.find('.nav-next');
			_.$navPrevious = _.$viewer.find('.nav-previous');
			_.$main = $('#main');

			if (!_.$main.find('> .toggle').length) {
				$('<div class="toggle"></div>').appendTo(_.$main);
			}

			_.$toggle = _.$main.find('> .toggle');
		},

		initEvents: function() {
			_.$window.on('load', function() {
				_.$body.removeClass('is-preload-0');

				window.setTimeout(function() {
					_.$body.removeClass('is-preload-1');
				}, 100);

				window.setTimeout(function() {
					_.$body.removeClass('is-preload-2');
				}, 100 + Math.max(_.settings.layoutDuration - 150, 0));
			});

			// Fallback so preload classes never stay stuck on local file loads.
			window.setTimeout(function() {
				_.$body.removeClass('is-preload-0 is-preload-1 is-preload-2');
			}, 1200);

			var resizeTimeout;
			_.$window.on('resize', function() {
				_.$body.addClass('is-preload-0');
				window.clearTimeout(resizeTimeout);

				resizeTimeout = window.setTimeout(function() {
					_.$body.removeClass('is-preload-0');
				}, 100);
			});

			_.$viewer.on('touchend', function() {
				if (breakpoints.active('<=medium'))
					_.hide();
			});

			_.$viewer
				.on('touchstart', function(event) {
					_.$viewer.touchPosX = event.originalEvent.touches[0].pageX;
					_.$viewer.touchPosY = event.originalEvent.touches[0].pageY;
				})
				.on('touchmove', function(event) {
					if (_.$viewer.touchPosX === null || _.$viewer.touchPosY === null)
						return;

					var diffX = _.$viewer.touchPosX - event.originalEvent.touches[0].pageX,
						diffY = _.$viewer.touchPosY - event.originalEvent.touches[0].pageY,
						boundary = 20,
						delta = 50;

					if ((diffY < boundary && diffY > (-1 * boundary)) && (diffX > delta))
						_.next();
					else if ((diffY < boundary && diffY > (-1 * boundary)) && (diffX < (-1 * delta)))
						_.previous();

					var th = _.$viewer.outerHeight(),
						ts = (_.$viewer.get(0).scrollHeight - _.$viewer.scrollTop());

					if ((_.$viewer.scrollTop() <= 0 && diffY < 0) || (ts > (th - 2) && ts < (th + 2) && diffY > 0)) {
						event.preventDefault();
						event.stopPropagation();
					}
				});

			_.$main
				.on('touchstart', function(event) {
					if (breakpoints.active('<=xsmall'))
						return;

					_.$main.touchPosX = event.originalEvent.touches[0].pageX;
					_.$main.touchPosY = event.originalEvent.touches[0].pageY;
				})
				.on('touchmove', function(event) {
					if (breakpoints.active('<=xsmall'))
						return;

					if (_.$main.touchPosX === null || _.$main.touchPosY === null)
						return;

					var diffX = _.$main.touchPosX - event.originalEvent.touches[0].pageX,
						diffY = _.$main.touchPosY - event.originalEvent.touches[0].pageY,
						boundary = 20,
						delta = 50,
						result = false;

					switch (_.settings.mainSide) {
						case 'left':
							result = (diffY < boundary && diffY > (-1 * boundary)) && (diffX > delta);
							break;
						case 'right':
							result = (diffY < boundary && diffY > (-1 * boundary)) && (diffX < (-1 * delta));
							break;
						default:
							break;
					}

					if (result)
						_.hide();

					var th = _.$main.outerHeight(),
						ts = (_.$main.get(0).scrollHeight - _.$main.scrollTop());

					if ((_.$main.scrollTop() <= 0 && diffY < 0) || (ts > (th - 2) && ts < (th + 2) && diffY > 0)) {
						event.preventDefault();
						event.stopPropagation();
					}
				});

			_.$toggle.on('click', function() {
				_.toggle();
			});

			_.$toggle.on('touchend', function(event) {
				event.stopPropagation();
			});

			_.$navNext.on('click', function() {
				_.next();
			});

			_.$navPrevious.on('click', function() {
				_.previous();
			});

			_.$body.on('keydown', 'input,select,textarea', function(event) {
				event.stopPropagation();
			});

			_.$window.on('keydown', function(event) {
				if (breakpoints.active('<=xsmall'))
					return;

				if (event.keyCode in _.keys) {
					event.stopPropagation();
					event.preventDefault();
					(_.keys[event.keyCode])();
				}
			});
		},

		initViewer: function() {
			_.$thumbnails.on('click', '.thumbnail', function(event) {
				var $this = $(this);
				event.preventDefault();
				event.stopPropagation();

				if (_.locked)
					$this.blur();

				_.switchTo($this.data('index'));
			});

			_.$thumbnails.children().each(function() {
				var $this = $(this),
					$thumbnail = $this.children('.thumbnail'),
					href = $thumbnail.attr('href'),
					dataType = $thumbnail.data('type'),
					poster = $thumbnail.data('poster') || $thumbnail.find('img').attr('src') || '',
					media = getMediaInfo(href, dataType),
					s;

				s = {
					$parent: $this,
					$slide: null,
					$slideImage: null,
					$slideBlur: null,
					$slideCaption: null,
					$mediaEl: null,
					media: media,
					poster: poster,
					url: href,
					loaded: false
				};

				$this.attr('tabIndex', '-1');

				s.$slide = $('<div class="slide"><div class="blur-bg"></div><div class="caption"></div></div>');
				s.$slideBlur = s.$slide.children('.blur-bg');
				s.$slideCaption = s.$slide.find('.caption');

				if (poster) {
					s.$slideBlur.css({
						'background-image': 'url(' + poster + ')',
						'background-position': ($thumbnail.data('position') || 'center')
					});
				}

				if (media.kind === 'youtube') {
					s.$mediaEl = $('<iframe></iframe>').attr({
						src: media.src,
						title: $this.find('h2').first().text().trim() || 'Embedded video',
						referrerpolicy: 'strict-origin-when-cross-origin',
						allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
						allowfullscreen: true
					}).css({
						position: 'relative',
						display: 'block',
						width: '80vw',
						maxWidth: '960px',
						aspectRatio: '16 / 9',
						height: 'auto',
						border: '0',
						flex: '0 0 auto',
						zIndex: 2,
						backgroundColor: '#000'
					});
					s.$mediaEl.insertAfter(s.$slideBlur);
					s.loaded = true;
				} else if (media.kind === 'video') {
					s.$mediaEl = $('<video controls playsinline preload="metadata"></video>');
					if (poster) {
						s.$mediaEl.attr('poster', poster);
					}
					s.$mediaEl.append($('<source>').attr({
						src: media.src,
						type: 'video/mp4'
					}));
					s.$mediaEl.css({
						position: 'relative',
						display: 'block',
						width: '100%',
						maxWidth: '100%',
                        aspectRatio: '16 / 9',
						height: 'auto',
                        border: '0',
						flex: '0 1 auto',
						zIndex: 2,
						backgroundColor: '#000'
					});
					s.$mediaEl.insertAfter(s.$slideBlur);
					s.loaded = true;
				} else {
					s.$slideImage = $('<div class="image"></div>').css({
						'background-image': '',
						'background-position': ($thumbnail.data('position') || 'center')
					});
					s.$mediaEl = s.$slideImage;
					s.$mediaEl.insertAfter(s.$slideBlur);
				}

				$this.children().not($thumbnail).appendTo(s.$slideCaption);

				_.slides.push(s);
				$thumbnail.data('index', _.slides.length - 1);
			});
		},

		init: function() {
			breakpoints({
				xlarge:  [ '1281px',  '1680px' ],
				large:   [ '981px',   '1280px' ],
				medium:  [ '737px',   '980px'  ],
				small:   [ '481px',   '736px'  ],
				xsmall:  [ null,      '480px'  ]
			});

			_.initProperties();
			_.initViewer();
			_.initEvents();

			if (_.slides.length > 0 && _.current === null) {
				_.switchTo(0, true);
			}

			breakpoints.on('>xsmall', function() {
				if (_.current === null && _.slides.length > 0)
					_.switchTo(0, true);
			});
		},

		switchTo: function(index, noHide) {
			if (!_.slides[index])
				return;

			if (_.current == index && !breakpoints.active('<=xsmall'))
				return;

			if (_.locked)
				return;

			_.locked = true;

			if (!noHide && breakpoints.active('<=medium'))
				_.hide();

			var oldSlide = (_.current !== null ? _.slides[_.current] : null),
				newSlide = _.slides[index];

			_.current = index;

			if (oldSlide) {
				oldSlide.$parent.removeClass('active');
				oldSlide.$slide.removeClass('active');

				if (oldSlide.media && oldSlide.media.kind === 'video') {
					var oldVideo = oldSlide.$mediaEl.find('video').addBack('video').get(0);
					if (oldVideo && typeof oldVideo.pause === 'function')
						oldVideo.pause();
				} else if (oldSlide.media && oldSlide.media.kind === 'youtube') {
					var currentSrc = oldSlide.$mediaEl.attr('src');
					oldSlide.$mediaEl.attr('src', '');
					oldSlide.$mediaEl.attr('src', currentSrc);
				}
			}

			newSlide.$parent
				.addClass('active')
				.focus();

			var f = function() {
				if (oldSlide)
					oldSlide.$slide.detach();

				newSlide.$slide.appendTo(_.$viewer);

				if (newSlide.media && (newSlide.media.kind === 'youtube' || newSlide.media.kind === 'video')) {
					window.setTimeout(function() {
						newSlide.$slide.removeClass('loading').addClass('active');
						window.setTimeout(function() {
							_.locked = false;
						}, 100);
					}, 50);
					return;
				}

				if (!newSlide.loaded) {
					window.setTimeout(function() {
						newSlide.$slide.addClass('loading');

						$('<img src="' + newSlide.url + '" />').on('load', function() {
							newSlide.$slideImage.css('background-image', 'url(' + newSlide.url + ')');
							newSlide.$slideBlur.css('background-image', 'url(' + newSlide.url + ')');
							newSlide.loaded = true;
							newSlide.$slide.removeClass('loading');
							newSlide.$slide.addClass('active');

							window.setTimeout(function() {
								_.locked = false;
							}, 100);
						});
					}, 100);
				} else {
					window.setTimeout(function() {
						newSlide.$slide.addClass('active');
						window.setTimeout(function() {
							_.locked = false;
						}, 100);
					}, 100);
				}
			};

			if (!oldSlide)
				(f)();
			else
				window.setTimeout(f, _.settings.slideDuration);
		},

		next: function() {
			var i, c = _.current, l = _.slides.length;
			i = (c >= l - 1) ? 0 : c + 1;
			_.switchTo(i);
		},

		previous: function() {
			var i, c = _.current, l = _.slides.length;
			i = (c <= 0) ? l - 1 : c - 1;
			_.switchTo(i);
		},

		up: function() {
			if (_.$body.hasClass('fullscreen'))
				return;

			var i, c = _.current, l = _.slides.length, tpr = _.settings.thumbnailsPerRow;
			if (c <= (tpr - 1))
				i = l - (tpr - 1 - c) - 1;
			else
				i = c - tpr;

			_.switchTo(i);
		},

		down: function() {
			if (_.$body.hasClass('fullscreen'))
				return;

			var i, c = _.current, l = _.slides.length, tpr = _.settings.thumbnailsPerRow;
			if (c >= l - tpr)
				i = c - l + tpr;
			else
				i = c + tpr;

			_.switchTo(i);
		},

		show: function() {
			if (!_.$body.hasClass('fullscreen'))
				return;

			_.$body.removeClass('fullscreen');
			_.$main.focus();
		},

		hide: function() {
			if (_.$body.hasClass('fullscreen'))
				return;

			_.$body.addClass('fullscreen');
			_.$main.blur();
		},

		toggle: function() {
			if (_.$body.hasClass('fullscreen'))
				_.show();
			else
				_.hide();
		}
	};

	return _;
})(jQuery);

main.init();