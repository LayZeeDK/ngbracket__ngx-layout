/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { DIR_DOCUMENT } from '@angular/cdk/bidi';
import { CommonModule, isPlatformServer } from '@angular/common';
import {
  Component,
  Injectable,
  PLATFORM_ID,
  ChangeDetectionStrategy,
  Type,
} from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import {
  SERVER_TOKEN,
  StyleBuilder,
  StyleUtils,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
} from '@ngbracket/ngx-layout/core';
import {
  FlexDirective,
  FlexOffsetDirective,
  LayoutDirective,
  FlexModule,
  FlexOffsetStyleBuilder,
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

describe('flex-offset directive', () => {
  let fixture: ComponentFixture<any>;
  let fakeDocument: {
    body: { dir?: string };
    documentElement: { dir?: string };
  };
  let styler: StyleUtils;
  let platformId: Object;
  let componentWithTemplate = (template: string) => {
    fixture = overrideTestComponent(TestFlexComponent, template);

    inject(
      [StyleUtils, PLATFORM_ID],
      (_styler: StyleUtils, _platformId: Object) => {
        styler = _styler;
        platformId = _platformId;
      },
    )();
  };

  beforeEach(() => {
    fakeDocument = { body: {}, documentElement: {} };

    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        FlexLayoutModule.withConfig({
          multiplier: {
            value: 4,
            unit: 'px',
          },
        }),
        TestFlexComponent,
      ],
      providers: [
        { provide: DIR_DOCUMENT, useValue: fakeDocument },
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add correct styles for default `fxFlexOffset` usage', () => {
      componentWithTemplate(`<div fxFlexOffset='32px' fxFlex></div>`);
      fixture.detectChanges();

      let dom = fixture.debugElement.children[0];
      expectElementStyles(
        dom.nativeElement,
        { 'margin-left': '32px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        dom.nativeElement,
        { flex: '1 1 0%' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for default `fxFlexOffset` usage w/ mulitplier', () => {
      componentWithTemplate(`<div fxFlexOffset='8x' fxFlex></div>`);
      fixture.detectChanges();

      let dom = fixture.debugElement.children[0];
      expectElementStyles(
        dom.nativeElement,
        { 'margin-left': '32px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        dom.nativeElement,
        { flex: '1 1 0%' },
        styler,
        true,
        true,
      );
    });

    it('should work with percentage values', () => {
      componentWithTemplate(`<div fxFlexOffset='17' fxFlex='37'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
          'box-sizing': 'border-box',
          'margin-left': '17%',
        },
        styler,
        true,
        true,
      );
    });

    it('should work fxLayout parents', () => {
      componentWithTemplate(`
        <div fxLayout='column' class='test'>
          <div fxFlex='30px' fxFlexOffset='17px'>  </div>
        </div>
      `);
      fixture.detectChanges();
      let parent = fixture.debugElement.queryAll(By.css('.test'))[0];
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];

      // parent flex-direction found with 'column' with child height styles
      expectElementStyles(
        parent.nativeElement,
        { 'flex-direction': 'column', display: 'flex' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'margin-top': '17px' },
        styler,
        true,
        true,
      );
    });

    it('should CSS stylesheet and not inject flex-direction on parent', () => {
      componentWithTemplate(`
        <style>
          .test { flex-direction:column; display: flex; }
        </style>
        <div class='test'>
          <div fxFlexOffset='41px' fxFlex='30px'></div>
        </div>
      `);

      fixture.detectChanges();
      let parent = fixture.debugElement.queryAll(By.css('.test'))[0];
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];

      // TODO(CaerusKaru): Domino is unable to detect these styles properly
      if (!isPlatformServer(platformId)) {
        // parent flex-direction found with 'column' with child height styles
        expectElementStyles(
          parent.nativeElement,
          { 'flex-direction': 'column', display: 'flex' },
          styler,
          true,
          true,
        );
        expectElementStyles(
          element.nativeElement,
          { 'margin-top': '41px' },
          styler,
          true,
          true,
        );
      }
    });

    it('should work with styled-parent flex directions', () => {
      componentWithTemplate(`
        <div fxLayout='row'>
          <div style='flex-direction:column' class='parent'>
            <div fxFlex='60px' fxFlexOffset='21'>  </div>
          </div>
        </div>
      `);
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      let parent = fixture.debugElement.queryAll(By.css('.parent'))[0];

      // parent flex-direction found with 'column'; set child with height styles
      expectElementStyles(
        element.nativeElement,
        { 'margin-top': '21%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        parent.nativeElement,
        { 'flex-direction': 'column' },
        styler,
        true,
        true,
      );
    });

    it('should ignore fxLayout settings on same element', () => {
      componentWithTemplate(`
          <div fxLayout='column' fxFlex='37%' fxFlexOffset='52px' >
          </div>
        `);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
          flex: '1 1 100%',
          'margin-left': '52px',
        },
        styler,
        true,
        false,
      );
    });

    it('should set margin-right for rtl layouts on document body', () => {
      fakeDocument.body.dir = 'rtl';
      componentWithTemplate(`
        <div fxLayout='row' class='test'>
          <div fxFlex='30px' fxFlexOffset='17px'>  </div>
        </div>
      `);
      fixture.detectChanges();

      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { 'margin-right': '17px' },
        styler,
        true,
        true,
      );
    });

    it('should set margin-right for rtl layouts on documentElement', () => {
      fakeDocument.documentElement.dir = 'rtl';
      componentWithTemplate(`
        <div fxLayout='row' class='test'>
          <div fxFlex='30px' fxFlexOffset='17px'>  </div>
        </div>
      `);
      fixture.detectChanges();

      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { 'margin-right': '17px' },
        styler,
        true,
        true,
      );
    });

    it('should set margin-left for ltr layouts', () => {
      componentWithTemplate(`
        <div fxLayout='row' class='test'>
          <div fxFlex='30px' fxFlexOffset='17px'>  </div>
        </div>
      `);
      fixture.detectChanges();

      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { 'margin-left': '17px' },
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
          TestFlexComponent,
        ],
        providers: [
          MockMatchMediaProvider,
          {
            provide: FlexOffsetStyleBuilder,
            useClass: MockFlexOffsetStyleBuilder,
          },
        ],
      });
    });

    it('should set flex offset not to input', () => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlexOffset="25"></div>
        </div>
      `);
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlexOffset]'))[0];
      expectElementStyles(
        element.nativeElement,
        { 'margin-top': '10px' },
        styler,
        true,
        true,
      );
    });
  });
});

@Injectable({ providedIn: FlexModule })
export class MockFlexOffsetStyleBuilder extends StyleBuilder {
  override shouldCache = false;
  buildStyles(_input: string) {
    return { 'margin-top': '10px' };
  }
}

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-component-shell',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, LayoutDirective, FlexDirective, FlexOffsetDirective],
})
class TestFlexComponent {
  direction = 'column';
}
