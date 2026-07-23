/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { CommonModule, isPlatformServer } from '@angular/common';
import {
  Component,
  PLATFORM_ID,
  ChangeDetectionStrategy,
  Type,
} from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  SERVER_TOKEN,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';

import { FlexLayoutModule } from '../../module';
import { ImgSrcDirective } from '@ngbracket/ngx-layout/extended';
import { By } from '@angular/platform-browser';
import { applyCssPrefixes } from '@ngbracket/ngx-layout/_private-utils';

type StyleExpectation = Record<string, string> | string;

function nativeElementFromFixture(
  fixture: ComponentFixture<any>,
  instanceOptions?: object,
): HTMLElement {
  Object.assign(fixture.componentInstance, instanceOptions || {});
  fixture.detectChanges();

  return fixture.debugElement.children[0].nativeElement;
}

function expectElementStyles(
  element: HTMLElement,
  styles: StyleExpectation,
  styler: StyleUtils,
  inlineOnly: boolean,
  expected: boolean,
): void {
  const styleMap = typeof styles === 'string' ? { [styles]: '' } : styles;

  let allStylesMatch = Object.keys(styleMap).length !== 0;

  for (const [property, value] of Object.entries(styleMap)) {
    const actual = styler.lookupStyle(element, property, inlineOnly);
    const prefixedStyles = applyCssPrefixes({ [property]: value });
    const hasStyle =
      value === '*'
        ? actual !== ''
        : actual === value ||
          Object.entries(prefixedStyles).some(
            ([prefixedProperty, prefixedValue]) =>
              styler.lookupStyle(element, prefixedProperty, inlineOnly) ===
              prefixedValue,
          );

    allStylesMatch = allStylesMatch && hasStyle;
  }

  expect(allStylesMatch).toBe(expected);
}

function overrideTestComponent<T>(
  component: Type<T>,
  template: string,
  styles: string[] = [],
): ComponentFixture<T> {
  return TestBed.overrideComponent(component, {
    set: {
      template,
      styles,
    },
  }).createComponent(component);
}

const SRC_URLS = {
  xs: [
    'https://dummyimage.com/300x200/c7751e/fff.png',
    'https://dummyimage.com/300x200/c7751e/000.png',
  ],
  'gt-xs': [
    'https://dummyimage.com/400x250/c7c224/fff.png',
    'https://dummyimage.com/400x250/c7c224/000.png',
  ],
  md: [
    'https://dummyimage.com/500x300/76c720/fff.png',
    'https://dummyimage.com/500x300/76c720/000.png',
  ],
  'lt-lg': [
    'https://dummyimage.com/600x350/25c794/fff.png',
    'https://dummyimage.com/600x350/25c794/000.png',
  ],
  lg: [
    'https://dummyimage.com/700x400/258cc7/fff.png',
    'https://dummyimage.com/700x400/258cc7/000.png',
  ],
  'lt-xl': [
    'https://dummyimage.com/800x500/b925c7/ffffff.png',
    'https://dummyimage.com/800x500/b925c7/000.png',
  ],
};
const DEFAULT_SRC = 'https://dummyimage.com/300x300/c72538/ffffff.png';

describe('img-src directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let platformId: Object;
  let styler: StyleUtils;

  let componentWithTemplate = (template: string) => {
    fixture = overrideTestComponent(TestSrcComponent, template);

    inject(
      [MatchMedia, PLATFORM_ID, StyleUtils],
      (
        _matchMedia: MockMatchMedia,
        _platformId: Object,
        _styler: StyleUtils,
      ) => {
        mediaController = _matchMedia;
        platformId = _platformId;
        styler = _styler;
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, FlexLayoutModule, TestSrcComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static api', () => {
    it('should preserve the static src attribute', () => {
      let url = 'https://dummyimage.com/300x300/c72538/ffffff.png';
      componentWithTemplate(`
        <img src="${url}">
      `);
      const img = fixture.debugElement.queryAll(By.css('img'))[0].nativeElement;

      fixture.detectChanges();
      expect(img.getAttribute('src')).toEqual(url);
    });

    it('should work with empty src attributes', () => {
      componentWithTemplate(`
        <img src="">
      `);
      const img = fixture.debugElement.queryAll(By.css('img'))[0].nativeElement;

      fixture.detectChanges();
      expect(img.getAttribute('src')).toBe('');
    });

    it('should work standard input bindings', () => {
      componentWithTemplate(`
        <img [src]="defaultSrc" [src.xs]="xsSrc">
      `);
      const img = fixture.debugElement.queryAll(By.css('img'))[0];
      const imgEl = img.nativeElement;

      fixture.detectChanges();
      if (isPlatformServer(platformId)) {
        expectElementStyles(
          img.nativeElement,
          {
            content: 'url(https://dummyimage.com/300x300/c72538/ffffff.png)',
          },
          styler,
          true,
          true,
        );

        let url = 'https://dummyimage.com/700x400/258cc7/fff.png';
        fixture.componentInstance.defaultSrc = url;
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${url})`,
          },
          styler,
          true,
          true,
        );
      } else {
        expect(imgEl.getAttribute('src')).toBe(
          'https://dummyimage.com/300x300/c72538/ffffff.png',
        );

        let url = 'https://dummyimage.com/700x400/258cc7/fff.png';
        fixture.componentInstance.defaultSrc = url;
        fixture.detectChanges();
        expect(imgEl.getAttribute('src')).toBe(url);
      }
    });

    it('should work when `src` value is not defined', () => {
      componentWithTemplate(`
        <img src>
      `);

      const img = fixture.debugElement.queryAll(By.css('img'))[0].nativeElement;
      fixture.detectChanges();
      expect(img.getAttribute('src')).toBe('');
    });

    it('should only work with "<img>" elements.', () => {
      componentWithTemplate(`
        <iframe src.xs="none.png" >
      `);

      const img = fixture.debugElement.queryAll(By.css('iframe'))[0]
        .nativeElement;
      fixture.detectChanges();
      expect(img.getAttribute('src')).not.toBe('');
    });

    it('should not replace src on the server', () => {
      if (isPlatformServer(platformId)) {
        componentWithTemplate(`
          <img src="https://dummyimage.com/300x300/c72538/ffffff.png">
        `);

        const img = fixture.debugElement.queryAll(By.css('img'))[0];
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: 'url(https://dummyimage.com/300x300/c72538/ffffff.png)',
          },
          styler,
          true,
          false,
        );
      }
    });
  });

  describe('with responsive api', () => {
    it('should work on the server', () => {
      if (isPlatformServer(platformId)) {
        componentWithTemplate(`
          <img [src]="'https://dummyimage.com/300x300/c72538/ffffff.png'" [src.md]="mdSrc">
        `);
        fixture.detectChanges();

        const img = fixture.debugElement.queryAll(By.css('img'))[0];

        expectElementStyles(
          img.nativeElement,
          {
            content: `url(https://dummyimage.com/300x300/c72538/ffffff.png)`,
          },
          styler,
          true,
          true,
        );

        mediaController.activate('md');
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${SRC_URLS['md'][0]})`,
          },
          styler,
          true,
          true,
        );
      }
    });

    it('should work with a isolated image element and responsive srcs', () => {
      componentWithTemplate(`
        <img [src]="xsSrc"
             [src.md]="mdSrc">
      `);
      fixture.detectChanges();

      let img = fixture.debugElement.queryAll(By.css('img'))[0];
      let imgEl = img.nativeElement;

      mediaController.activate('md');
      fixture.detectChanges();
      expect(imgEl).toBeDefined();
      if (isPlatformServer(platformId)) {
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${SRC_URLS['md'][0]})`,
          },
          styler,
          true,
          true,
        );

        // When activating an unused breakpoint, fallback to default [src] value
        mediaController.activate('xl');
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${SRC_URLS['xs'][0]})`,
          },
          styler,
          true,
          true,
        );
      } else {
        expect(imgEl.getAttribute('src')).toBe(SRC_URLS['md'][0]);

        // When activating an unused breakpoint, fallback to default [src] value
        mediaController.activate('xl');
        fixture.detectChanges();
        expect(imgEl.getAttribute('src')).toBe(SRC_URLS['xs'][0]);
      }
    });

    it('should work with responsive srcs, starting and ending with fallback', () => {
      const defaultSrc = 'https://www.gstatic.com/webp/gallery2/1.png';
      const xsSrc = 'https://www.gstatic.com/webp/gallery3/1.png';
      componentWithTemplate(`
        <img src="${defaultSrc}" src.xs="${xsSrc}">
      `);
      fixture.detectChanges();

      let img = fixture.debugElement.queryAll(By.css('img'))[0];
      let imgEl = img.nativeElement;
      expect(imgEl).toBeDefined();
      if (isPlatformServer(platformId)) {
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${defaultSrc})`,
          },
          styler,
          true,
          true,
        );

        mediaController.activate('xs');
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${xsSrc})`,
          },
          styler,
          true,
          true,
        );

        mediaController.activate('lg');
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${defaultSrc})`,
          },
          styler,
          true,
          true,
        );
      } else {
        expect(imgEl.getAttribute('src')).toBe(defaultSrc);

        mediaController.activate('xs');
        fixture.detectChanges();
        expect(imgEl.getAttribute('src')).toBe(xsSrc);

        mediaController.activate('lg');
        fixture.detectChanges();
        expect(imgEl.getAttribute('src')).toBe(defaultSrc);
      }
    });

    it('should work if default [src] is not defined', () => {
      componentWithTemplate(`
         <img [src.md]="mdSrc">
       `);
      fixture.detectChanges();
      mediaController.activate('md');
      fixture.detectChanges();

      let img = fixture.debugElement.queryAll(By.css('img'))[0];
      let imgEl = img.nativeElement;
      expect(imgEl).toBeDefined();
      if (isPlatformServer(platformId)) {
        expect(imgEl.getAttribute('src')).toBe('');
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${SRC_URLS['md'][0]})`,
          },
          styler,
          true,
          true,
        );

        // When activating an unused breakpoint, fallback to default [src] value
        mediaController.activate('xl');
        fixture.detectChanges();
        expectElementStyles(
          img.nativeElement,
          {
            content: `url(${SRC_URLS['md'][0]})`,
          },
          styler,
          true,
          false,
        );
        expect(imgEl.getAttribute('src')).toBe('');
      } else {
        expect(imgEl.getAttribute('src')).toBe(SRC_URLS['md'][0]);

        // When activating an unused breakpoint, fallback to default [src] value
        mediaController.activate('xl');
        fixture.detectChanges();
        expect(imgEl.getAttribute('src')).toBe('');
      }
    });
  });
});

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-src-api',
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, ImgSrcDirective],
})
class TestSrcComponent {
  defaultSrc = '';
  xsSrc = '';
  mdSrc = '';
  lgSrc = '';

  constructor() {
    this.defaultSrc = DEFAULT_SRC;
    this.xsSrc = SRC_URLS['xs'][0];
    this.mdSrc = SRC_URLS['md'][0];
    this.lgSrc = SRC_URLS['lg'][0];
  }
}
