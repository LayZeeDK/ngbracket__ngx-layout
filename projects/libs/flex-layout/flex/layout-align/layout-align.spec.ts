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
  Injectable,
  OnInit,
  ChangeDetectionStrategy,
  Type,
} from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import {
  FlexDirective,
  FlexOffsetDirective,
  LayoutAlignDirective,
  LayoutDirective,
  LayoutGapDirective,
} from '@ngbracket/ngx-layout/flex';
import {
  extendObject,
  applyCssPrefixes,
} from '@ngbracket/ngx-layout/_private-utils';

import {
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  SERVER_TOKEN,
  StyleBuilder,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';
import {
  FlexModule,
  LayoutAlignStyleBuilder,
} from '@ngbracket/ngx-layout/flex';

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

describe('layout-align directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let styler: StyleUtils;
  let createTestComponent = (template: string) => {
    fixture = overrideTestComponent(TestLayoutAlignComponent, template);

    inject(
      [MatchMedia, Platform, StyleUtils],
      (
        _matchMedia: MockMatchMedia,
        _platform: Platform,
        _styler: StyleUtils,
      ) => {
        mediaController = _matchMedia;
        platform = _platform;
        styler = _styler;
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, FlexLayoutModule, TestLayoutAlignComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add work without a peer `fxLayout` directive', () => {
      createTestComponent(`<div fxLayoutAlign></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'row',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should add correct styles for default `fxLayoutAlign` usage', () => {
      createTestComponent(`<div fxLayoutAlign></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'flex-start',
          'align-items': 'stretch',
          'align-content': 'stretch',
        },
        styler,
        true,
        true,
      );
    });
    it('should add preserve fxLayout', () => {
      createTestComponent(`<div fxLayout='column' fxLayoutAlign></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'column',
          'box-sizing': 'border-box',
          'justify-content': 'flex-start',
          'align-items': 'stretch',
          'align-content': 'stretch',
        },
        styler,
        true,
        true,
      );
    });
    it('should add preserve fxLayout in inline mode', () => {
      createTestComponent(`<div fxLayout='column inline' fxLayoutAlign></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-flex',
          'flex-direction': 'column',
          'box-sizing': 'border-box',
          'justify-content': 'flex-start',
          'align-items': 'stretch',
          'align-content': 'stretch',
        },
        styler,
        true,
        true,
      );
    });

    describe('for "main-axis" testing', () => {
      it('should add correct styles for `fxLayoutAlign="start"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-content': 'flex-start' }, CROSSAXIS_DEFAULTS),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="flex-start"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='flex-start'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-content': 'flex-start' }, CROSSAXIS_DEFAULTS),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="center"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='center'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-content': 'center' }, CROSSAXIS_DEFAULTS),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="space-around"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='space-around'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(
            { 'justify-content': 'space-around' },
            CROSSAXIS_DEFAULTS,
          ),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="space-evenly"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='space-evenly'></div>`);

        // Safari does not appear to support this property
        if (platform.SAFARI) {
          expectElementStyles(
            nativeElementFromFixture(fixture),
            extendObject(
              { 'justify-content': 'space-evenly' },
              CROSSAXIS_DEFAULTS,
            ),
            styler,
            true,
            true,
          );
        }
      });
      it('should add correct styles for `fxLayoutAlign="space-between"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='space-between'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(
            { 'justify-content': 'space-between' },
            CROSSAXIS_DEFAULTS,
          ),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="end"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='end'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-content': 'flex-end' }, CROSSAXIS_DEFAULTS),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="flex-end"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='flex-end'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-content': 'flex-end' }, CROSSAXIS_DEFAULTS),
          styler,
          true,
          true,
        );
      });
      it('should add ignore invalid main-axis values', () => {
        createTestComponent(`<div fxLayoutAlign='invalid'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject({ 'justify-content': 'flex-start' }, CROSSAXIS_DEFAULTS),
          styler,
          true,
          true,
        );
      });
    });

    describe('for "cross-axis" testing', () => {
      it('should add correct styles for `fxLayoutAlign="start start"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start start'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAINAXIS_DEFAULTS, {
            'align-items': 'flex-start',
            'align-content': 'flex-start',
          }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="start center"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start center'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAINAXIS_DEFAULTS, {
            'align-items': 'center',
            'align-content': 'center',
          }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="start end"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start end'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAINAXIS_DEFAULTS, {
            'align-items': 'flex-end',
            'align-content': 'flex-end',
          }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="start space-between"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start space-between'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAINAXIS_DEFAULTS, {
            'align-items': 'stretch',
            'align-content': 'space-between',
          }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="start space-around"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start space-around'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAINAXIS_DEFAULTS, {
            'align-items': 'stretch',
            'align-content': 'space-around',
          }),
          styler,
          true,
          true,
        );
      });
      it('should add correct styles for `fxLayoutAlign="start baseline"` usage', () => {
        createTestComponent(`<div fxLayoutAlign='start baseline'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'justify-content': 'flex-start',
            'align-items': 'baseline',
            'align-content': 'stretch',
          },
          styler,
          true,
          true,
        );
      });
      it('should add ignore invalid cross-axis values', () => {
        createTestComponent(`<div fxLayoutAlign='start invalid'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          extendObject(MAINAXIS_DEFAULTS, {
            'align-items': 'stretch',
            'align-content': 'stretch',
          }),
          styler,
          true,
          true,
        );
      });
      it('should add special styles for cross-axis `stretch`', () => {
        createTestComponent(`<div fxLayoutAlign='start stretch'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'max-height': '100%',
          },
          styler,
          true,
          true,
        );
      });
      it('should not add special styles when the cross-axis is not `stretch`', () => {
        createTestComponent(`
          <div fxLayout
               fxLayoutAlign='center center'>
          </div>
        `);

        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'max-height': '100%',
          },
          styler,
          true,
          false,
        );
      });
      it('should add special styles for cross-axis `stretch` when layout is `column`', () => {
        createTestComponent(
          `<div fxLayout="column" fxLayoutAlign='end stretch'></div>`,
        );
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'max-width': '100%',
          },
          styler,
          true,
          true,
        );
      });
    });

    describe('for dynamic inputs', () => {
      it('should add correct styles and ignore invalid axes values', () => {
        createTestComponent(`<div [fxLayoutAlign]='alignBy'></div>`);

        fixture.componentInstance.alignBy = 'center end';
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'justify-content': 'center',
            'align-items': 'flex-end',
            'align-content': 'flex-end',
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
      createTestComponent(`<div fxLayoutAlign='center center'></div>`);

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'align-items': 'center',
          'align-content': 'center',
        },
        styler,
        true,
        true,
      );
    });

    it('should add responsive styles when configured', () => {
      createTestComponent(`
        <div fxLayoutAlign='center center' fxLayoutAlign.md='end'></div>
      `);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'align-items': 'center',
          'align-content': 'center',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'flex-end',
          'align-items': 'stretch',
          'align-content': 'stretch',
        },
        styler,
        true,
        true,
      );
    });

    it('should add responsive styles with fxFlex', () => {
      createTestComponent(`
        <div fxFlex.gt-sm="25%" fxFlex.lt-md="100%" fxLayoutAlign="center end"></div>
      `);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '25%',
        },
        styler,
        true,
        false,
      );

      mediaController.activate('md', true);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '25%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('sm', true);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '25%',
        },
        styler,
        true,
        false,
      );
    });

    it('should update responsive styles when the layout direction changes', () => {
      createTestComponent(`
        <div fxLayout
             [fxLayout.md]='direction'
             fxLayoutAlign='center stretch'
             fxLayoutAlign.md='end stretch'>
        </div>
      `);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'max-height': '100%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'flex-end',
          'max-width': '100%',
        },
        styler,
        true,
        true,
      );
    });

    it('should undo special styles when cross-axis changes from `stretch` to anything else', () => {
      createTestComponent(`
        <div fxLayout
             fxLayoutAlign='center stretch'
             fxLayoutAlign.md='center center'>
        </div>
      `);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-height': '100%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-height': '100%',
        },
        styler,
        true,
        false,
      );
    });

    it('should fallback to default styles when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`
         <div fxLayout
              [fxLayout.md]='direction'
              fxLayoutAlign='center stretch'
              fxLayoutAlign.md='end stretch'>
         </div>
       `);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'max-height': '100%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'flex-end',
          'max-width': '100%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'max-height': '100%',
        },
        styler,
        true,
        true,
      );
    });

    it('should not fallback to value not registered with fxLayout', () => {
      createTestComponent(`
         <section fxLayout="row"
                  fxLayoutAlign.lt-md="center center">
         </section>
      `);

      mediaController.activate('lt-md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'align-items': 'center',
          'align-content': 'center',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'align-items': 'center',
          'align-content': 'center',
        },
        styler,
        true,
        false,
      );

      mediaController.activate('lt-md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'justify-content': 'center',
          'align-items': 'center',
          'align-content': 'center',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to closest overlapping value when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`
          <div  fxLayout
                fxLayout.md='column'
                fxLayoutAlign='start'
                fxLayoutAlign.gt-xs='end'
                fxLayoutAlign.md='center'>
          </div>
      `);

      mediaController.useOverlaps = true;

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
          'justify-content': 'flex-start',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
          'justify-content': 'center',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
          'justify-content': 'flex-start',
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
          'flex-direction': 'row',
          'justify-content': 'flex-end',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
          'justify-content': 'flex-start',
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
          'flex-direction': 'row',
          'justify-content': 'flex-end',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with custom builder', () => {
    beforeEach(() => {
      // Configure testbed to prepare services
      TestBed.configureTestingModule({
        imports: [
          CommonModule,
          FlexLayoutModule.withConfig({
            useColumnBasisZero: false,
            serverLoaded: true,
          }),
        ],
        providers: [
          MockMatchMediaProvider,
          {
            provide: LayoutAlignStyleBuilder,
            useClass: MockLayoutAlignStyleBuilder,
          },
        ],
      });
    });

    it('should set flex offset not to input', () => {
      createTestComponent(`
        <div fxLayoutAlign='start start'>
          <div fxFlexOffset="25"></div>
        </div>
      `);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'justify-content': 'flex-end' },
        styler,
        true,
        true,
      );
    });
  });
});

@Injectable({ providedIn: FlexModule })
export class MockLayoutAlignStyleBuilder extends StyleBuilder {
  override shouldCache = false;

  buildStyles(_input: string) {
    return { 'justify-content': 'flex-end' };
  }
}

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-layout',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    CommonModule,
    LayoutDirective,
    LayoutAlignDirective,
    FlexDirective,
    FlexOffsetDirective,
    LayoutGapDirective,
  ],
})
class TestLayoutAlignComponent implements OnInit {
  direction = 'column';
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
  'justify-content': 'flex-start',
  'align-items': 'stretch',
  'align-content': 'stretch',
};
const CROSSAXIS_DEFAULTS = {
  'align-items': 'stretch',
  'align-content': 'stretch',
};
const MAINAXIS_DEFAULTS = {
  'justify-content': 'flex-start',
};
