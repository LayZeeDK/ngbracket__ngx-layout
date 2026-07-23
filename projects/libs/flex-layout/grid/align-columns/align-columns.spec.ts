/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { Platform } from '@angular/cdk/platform';
import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  Type,
} from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';

import {
  extendObject,
  applyCssPrefixes,
} from '@ngbracket/ngx-layout/_private-utils';

import { GridModule } from '../module';
import { GridAlignColumnsDirective } from '@ngbracket/ngx-layout/grid';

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

describe('align columns directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let styler: StyleUtils;
  let shouldRun = true;
  let createTestComponent = (template: string) => {
    shouldRun = true;
    fixture = overrideTestComponent(TestAlignComponent, template);

    inject(
      [MatchMedia, StyleUtils, Platform],
      (
        _matchMedia: MockMatchMedia,
        _styler: StyleUtils,
        _platform: Platform,
      ) => {
        mediaController = _matchMedia;
        styler = _styler;

        // TODO(CaerusKaru): Grid tests won't work with Edge 14
        if (_platform.EDGE) {
          shouldRun = false;
        }
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, GridModule, TestAlignComponent],
      providers: [MockMatchMediaProvider],
    });
  });

  describe('with static features', () => {
    it('should add correct styles for default `gdAlignColumns` usage', () => {
      createTestComponent(`<div gdAlignColumns></div>`);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        DEFAULT_ALIGNS,
        styler,
        true,
        true,
      );
    });

    it('should work with inline grid', () => {
      createTestComponent(`<div gdAlignColumns gdInline></div>`);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        extendObject(
          {
            display: 'inline-grid',
          },
          DEFAULT_ALIGNS,
        ),
        styler,
        true,
        true,
      );
    });

    describe('for "main-axis" testing', () => {
      it('should add correct styles for `gdAlignColumns="start"` usage', () => {
        createTestComponent(`<div gdAlignColumns="start"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'start' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="end"` usage', () => {
        createTestComponent(`<div gdAlignColumns="end"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'end' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="stretch"` usage', () => {
        createTestComponent(`<div gdAlignColumns="stretch"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'stretch' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="center"` usage', () => {
        createTestComponent(`<div gdAlignColumns="center"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'center' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="space-around"` usage', () => {
        createTestComponent(`<div gdAlignColumns="space-around"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'space-around' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="space-between"` usage', () => {
        createTestComponent(`<div gdAlignColumns="space-between"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'space-between' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="space-evenly"` usage', () => {
        createTestComponent(`<div gdAlignColumns="space-evenly"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'align-content': 'space-evenly' }, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });

      it('should add ignore invalid row-axis values', () => {
        createTestComponent(`<div gdAlignColumns="invalid"></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAIN_DEFAULT, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
    });

    describe('for "cross-axis" testing', () => {
      it('should add correct styles for `gdAlignColumns="start start"` usage', () => {
        createTestComponent(`<div gdAlignColumns='start start'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAIN_DEFAULT, { 'align-items': 'start' }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="start center"` usage', () => {
        createTestComponent(`<div gdAlignColumns='start center'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAIN_DEFAULT, { 'align-items': 'center' }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdAlignColumns="start end"` usage', () => {
        createTestComponent(`<div gdAlignColumns='start end'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAIN_DEFAULT, { 'align-items': 'end' }),
          styler,
          true,
          true,
        );
      });
      it('should add ignore invalid column-axis values', () => {
        createTestComponent(`<div gdAlignColumns='start invalid'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAIN_DEFAULT, CROSS_DEFAULT),
          styler,
          true,
          true,
        );
      });
    });

    describe('for dynamic inputs', () => {
      it('should add correct styles and ignore invalid axes values', () => {
        createTestComponent(`<div [gdAlignColumns]='alignBy'></div>`);

        if (!shouldRun) {
          return;
        }

        fixture.componentInstance.alignBy = 'center end';
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'align-content': 'center',
            'align-items': 'end',
          },
          styler,
          true,
          true,
        );

        fixture.componentInstance.alignBy = 'invalid invalid';
        expectElementStyles(
          nativeElementFromFixture(fixture),
          DEFAULT_ALIGNS,
          styler,
          true,
          true,
        );

        fixture.componentInstance.alignBy = '';
        expectElementStyles(
          nativeElementFromFixture(fixture),
          DEFAULT_ALIGNS,
          styler,
          true,
          true,
        );
      });
    });
  });

  describe('with responsive features', () => {
    it('should ignore responsive changes when not configured', () => {
      createTestComponent(`<div gdAlignColumns='center center'></div>`);

      if (!shouldRun) {
        return;
      }

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'center',
          'align-items': 'center',
        },
        styler,
        true,
        true,
      );
    });

    it('should add responsive styles when configured', () => {
      createTestComponent(`
        <div gdAlignColumns='center center' gdAlignColumns.md='end'></div>
      `);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'center',
          'align-items': 'center',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'end',
          'align-items': 'stretch',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to default styles when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`
         <div gdAlignColumns='center stretch'
              gdAlignColumns.md='end stretch'>
         </div>
       `);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'center',
          'align-items': 'stretch',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'end',
          'align-items': 'stretch',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'center',
          'align-items': 'stretch',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to closest overlapping value when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`
          <div  gdAlignColumns='start'
                gdAlignColumns.gt-xs='end'
                gdAlignColumns.md='center'>
          </div>
      `);

      if (!shouldRun) {
        return;
      }

      mediaController.useOverlaps = true;

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'start',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'center',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'start',
        },
        styler,
        true,
        true,
      );

      // Should fallback to value for 'gt-xs' or default
      mediaController.activate('lg', true);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'end',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'start',
        },
        styler,
        true,
        true,
      );

      // Should fallback to value for 'gt-xs' or default
      mediaController.activate('xl', true);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'align-content': 'end',
        },
        styler,
        true,
        true,
      );
    });
  });
});

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-layout',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, GridAlignColumnsDirective],
})
class TestAlignComponent implements OnInit {
  mainAxis = 'start';
  crossAxis = 'end';

  set alignBy(style) {
    let vals = style.split(' ');
    this.mainAxis = vals[0];
    this.crossAxis = vals.length > 1 ? vals[1] : '';
  }

  get alignBy() {
    return `${this.mainAxis} ${this.crossAxis}`;
  }

  constructor() {}

  ngOnInit() {}
}

// *****************************************************************
// Template Component
// *****************************************************************

const DEFAULT_ALIGNS = {
  'align-content': 'start',
  'align-items': 'stretch',
};
const MAIN_DEFAULT = {
  'align-content': 'start',
};
const CROSS_DEFAULT = {
  'align-items': 'stretch',
};
