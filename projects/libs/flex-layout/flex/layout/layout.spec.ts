/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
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
  SERVER_TOKEN,
  StyleBuilder,
  StyleUtils,
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
} from '@ngbracket/ngx-layout/core';
import {
  FlexModule,
  LayoutDirective,
  LayoutStyleBuilder,
} from '@ngbracket/ngx-layout/flex';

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

describe('layout directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let styler: StyleUtils;
  let createTestComponent = (template: string) => {
    fixture = overrideTestComponent(TestLayoutComponent, template);

    inject(
      [MatchMedia, StyleUtils],
      (_matchMedia: MockMatchMedia, _styler: StyleUtils) => {
        mediaController = _matchMedia;
        styler = _styler;
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        FlexLayoutModule.withConfig({ detectLayoutDisplay: true }),
      ],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add correct styles for default `fxLayout` usage', () => {
      createTestComponent(`<div fxLayout></div>`);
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
    it('should add correct styles for `fxLayout="row"` usage', () => {
      createTestComponent(`<div fxLayout='row'></div>`);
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
    it('should not override pre-existing styles', () => {
      createTestComponent(`<div fxLayout style="display: none;"></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'none',
          'flex-direction': 'row',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should add correct styles for `fxLayout="row wrap"` usage', () => {
      createTestComponent(`<div fxLayout='row wrap'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'row',
          'box-sizing': 'border-box',
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });
    it('should add correct styles for `fxLayout="column"` usage', () => {
      createTestComponent(`<div fxLayout='column'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'column',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should add correct styles for binding `[fxLayout]="direction"` usage', () => {
      createTestComponent(`<div [fxLayout]='direction'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'column',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should use default flex-direction for invalid value `fxLayout="invalid"` usage', () => {
      createTestComponent(`<div fxLayout='invalid'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );
    });
    it('should use default flex-direction for invalid binding value `[fxLayout]="direction"` usage', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`<div [fxLayout]='direction'></div>`);
      fixture.componentInstance.direction = 'invalid';
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );
    });
    it('should use update style with dynamic value changes `[fxLayout]="direction"` usage', () => {
      createTestComponent(`<div [fxLayout]='direction'></div>`);

      fixture.componentInstance.direction = 'invalid';
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );

      fixture.componentInstance.direction = 'column';
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
        },
        styler,
        true,
        true,
      );
    });

    it('should set row-reverse direction for nested fxLayout containers', () => {
      let template = `
        <div [fxLayout]='direction' (click)='toggleDirection()' class='colored box' >
          <div fxFlex='20'>  fxFlex='20'  </div>
          <div fxFlex='60'>  outer fxFlex='60'
            <div fxLayout='row-reverse' fxLayoutAlign='center center' class='colored box' >
              <div fxFlex='20'>  inner fxFlex='20'  </div>
              <div fxFlex='60'>  inner fxFlex='60'  </div>
              <div fxFlex >      inner fxFlex       </div>
            </div>
          </div>
          <div fxFlex >      fxFlex       </div>
        </div>
      `;
      let selector = '[fxLayout="row-reverse"]';

      createTestComponent(template);
      fixture.detectChanges();
      expectElementStyles(
        fixture.debugElement.queryAll(By.css(selector))[0].nativeElement,
        {
          'flex-direction': 'row-reverse',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with wrap options', () => {
    it('should recognize valid `wrap` option', () => {
      createTestComponent(`<div fxLayout='row wrap'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'row',
          'box-sizing': 'border-box',
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to `wrap` for invalid options', () => {
      createTestComponent(`<div fxLayout='row warpped'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to `wrap` for invalid options', () => {
      createTestComponent(`<div fxLayout='row wrap-rev'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });

    it('should have valid wrap with flex children', () => {
      createTestComponent(`<div fxLayout='row wrap'><div fxFlex></div></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with inline options', () => {
    it('should recognize valid `inline` option', () => {
      createTestComponent(`<div fxLayout='row inline'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-flex',
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );
    });

    it('should recognize `line` used with `wrap`', () => {
      createTestComponent(`<div fxLayout='row inline wrap'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-flex',
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });

    it('should recognize `inline` used with `wrap`', () => {
      createTestComponent(`<div fxLayout='row wrap inline'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-flex',
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to `wrap` for invalid options', () => {
      createTestComponent(`<div fxLayout='row inline wrap-rev'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-flex',
          'flex-wrap': 'wrap',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with responsive features', () => {
    it('should ignore responsive changes when not configured', () => {
      createTestComponent(`<div fxLayout='column'></div>`);
      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'column',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should add responsive styles when configured', () => {
      createTestComponent(
        `<div fxLayout fxLayout.md='column reverse-wrap'></div>`,
      );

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

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'flex',
          'flex-direction': 'column',
          'box-sizing': 'border-box',
          'flex-wrap': 'wrap-reverse',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-wrap': 'reverse-wrap',
        },
        styler,
        true,
        false,
      );
    });
    it('should update responsive styles when the active mediaQuery changes', () => {
      createTestComponent(`<div fxLayout fxLayout.md='column'></div>`);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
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
        },
        styler,
        true,
        true,
      );
      mediaController.activate('all');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );
    });

    it('should update styles with bindings and the active mediaQuery changes', () => {
      createTestComponent(`
          <div fxLayout='row'
               [fxLayout.md]='direction'>
          </div>
       `);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'row' },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'column' },
        styler,
        true,
        true,
      );

      fixture.componentInstance.direction = 'row';
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'row' },
        styler,
        true,
        true,
      );
    });
    it('should fallback to default styles when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`<div fxLayout fxLayout.md='column'></div>`);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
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
        },
        styler,
        true,
        true,
      );
      mediaController.activate('lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to default styles after multiple state changes', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(`<div fxLayout.md='column'></div>`);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
        },
        styler,
        true,
        false,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('lg');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
        },
        styler,
        true,
        false,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback to closest overlapping value when the active mediaQuery change is not configured', () => {
      // tslint:disable-line:max-line-length
      createTestComponent(
        `<div fxLayout fxLayout.gt-sm='column' fxLayout.md='row'></div>`,
      );

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('gt-sm');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
        },
        styler,
        true,
        true,
      );
      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );

      // Should fallback to value for 'gt-sm'
      mediaController.activate('lg', true);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'column',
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
            provide: LayoutStyleBuilder,
            useClass: MockLayoutStyleBuilder,
          },
        ],
      });
    });

    it('should set layout not to input', () => {
      createTestComponent(`
        <div fxLayout='column'>
          <div fxFlexOffset="25"></div>
        </div>
      `);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'inline-flex' },
        styler,
        true,
        true,
      );
    });
  });
});

@Injectable({ providedIn: FlexModule })
export class MockLayoutStyleBuilder extends StyleBuilder {
  override shouldCache = false;
  buildStyles(_input: string) {
    return { display: 'inline-flex', 'flex-direction': 'row' };
  }
}

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-layout',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, LayoutDirective],
})
class TestLayoutComponent implements OnInit {
  direction = 'column';

  constructor() {}

  ngOnInit() {}
}
