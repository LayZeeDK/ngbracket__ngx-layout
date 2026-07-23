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
  SERVER_TOKEN,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';

import {
  extendObject,
  applyCssPrefixes,
} from '@ngbracket/ngx-layout/_private-utils';

import { FlexLayoutModule } from '../../module';
import { GridAlignDirective } from '@ngbracket/ngx-layout/grid';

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

describe('align directive', () => {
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
      imports: [CommonModule, FlexLayoutModule, TestAlignComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add correct styles for default `fxLayoutAlign` usage', () => {
      createTestComponent(`<div gdGridAlign></div>`);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'justify-self': 'stretch' },
        styler,
        true,
        true,
      );
    });

    describe('for "main-axis" testing', () => {
      it('should add correct styles for `gdGridAlign="start"` usage', () => {
        createTestComponent(`<div gdGridAlign='start'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-self': 'start' }, COLUMN_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdGridAlign="center"` usage', () => {
        createTestComponent(`<div gdGridAlign='center'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-self': 'center' }, COLUMN_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdGridAlign="end"` usage', () => {
        createTestComponent(`<div gdGridAlign='end'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-self': 'end' }, COLUMN_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdGridAlign="stretch"` usage', () => {
        createTestComponent(`<div gdGridAlign='stretch'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-self': 'stretch' }, COLUMN_DEFAULT),
          styler,
          true,
          true,
        );
      });
      it('should add ignore invalid row-axis values', () => {
        createTestComponent(`<div gdGridAlign='invalid'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-self': 'stretch' }, COLUMN_DEFAULT),
          styler,
          true,
          true,
        );
      });
    });

    describe('for "column-axis" testing', () => {
      it('should add correct styles for `gdGridAlign="start start"` usage', () => {
        createTestComponent(`<div gdGridAlign='stretch start'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(ROW_DEFAULT, { 'align-self': 'start' }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdGridAlign="start center"` usage', () => {
        createTestComponent(`<div gdGridAlign='stretch center'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(ROW_DEFAULT, { 'align-self': 'center' }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `gdGridAlign="start end"` usage', () => {
        createTestComponent(`<div gdGridAlign='stretch end'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(ROW_DEFAULT, { 'align-self': 'end' }),
          styler,
          true,
          true,
        );
      });
      it('should add ignore invalid column-axis values', () => {
        createTestComponent(`<div gdGridAlign='stretch invalid'></div>`);

        if (!shouldRun) {
          return;
        }

        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(ROW_DEFAULT, { 'align-self': 'stretch' }),
          styler,
          true,
          true,
        );
      });
    });

    describe('for dynamic inputs', () => {
      it('should add correct styles and ignore invalid axes values', () => {
        createTestComponent(`<div [gdGridAlign]='alignBy'></div>`);

        if (!shouldRun) {
          return;
        }

        fixture.componentInstance.alignBy = 'center end';
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'justify-self': 'center',
            'align-self': 'end',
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
      createTestComponent(`<div gdGridAlign='center center'></div>`);

      if (!shouldRun) {
        return;
      }

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'center',
          'align-self': 'center',
        },
        styler,
        true,
        true,
      );
    });

    it('should add responsive styles when configured', () => {
      createTestComponent(`
        <div gdGridAlign='center center' gdGridAlign.md='end'></div>
      `);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'center',
          'align-self': 'center',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'end',
          'align-self': 'stretch',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to default styles when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`
         <div gdGridAlign='center stretch'
              gdGridAlign.md='end stretch'>
         </div>
       `);

      if (!shouldRun) {
        return;
      }

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'center',
          'align-self': 'stretch',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'end',
          'align-self': 'stretch',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'center',
          'align-self': 'stretch',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to closest overlapping value when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`
          <div  gdGridAlign='start'
                gdGridAlign.gt-xs='end'
                gdGridAlign.md='center'>
          </div>
      `);

      if (!shouldRun) {
        return;
      }

      mediaController.useOverlaps = true;

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'start',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'start',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'center',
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
          'justify-self': 'end',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-self': 'start',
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
          'justify-self': 'end',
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
  imports: [CommonModule, GridAlignDirective],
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
  'justify-self': 'stretch',
  'align-self': 'stretch',
};
const ROW_DEFAULT = {
  'justify-self': 'stretch',
};
const COLUMN_DEFAULT = {
  'align-self': 'stretch',
};
