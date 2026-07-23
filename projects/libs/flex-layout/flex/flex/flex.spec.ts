import { Platform } from '@angular/cdk/platform';
import { CommonModule, isPlatformServer } from '@angular/common';
import {
  Component,
  Injectable,
  PLATFORM_ID,
  ViewChild,
  ChangeDetectionStrategy,
  Type,
} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  inject,
  TestBed,
} from '@angular/core/testing';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';

import {
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  StyleBuilder,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';
import {
  FlexDirective,
  LayoutDirective,
  FlexStyleBuilder,
} from '@ngbracket/ngx-layout/flex';
import { StyleDirective } from '@ngbracket/ngx-layout/extended';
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

describe('flex directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let styler: StyleUtils;
  let platform: Platform;
  let platformId: Object;
  let componentWithTemplate = (template: string) => {
    fixture = overrideTestComponent(TestFlexComponent, template);

    // Can only Inject() AFTER TestBed.override(...)
    inject(
      [MatchMedia, StyleUtils, Platform, PLATFORM_ID],
      (
        _matchMedia: MockMatchMedia,
        _styler: StyleUtils,
        _platform: Platform,
        _platformId: Object,
      ) => {
        mediaController = _matchMedia;
        styler = _styler;
        platform = _platform;
        platformId = _platformId;
      },
    )();

    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        CommonModule,
        FlexLayoutModule.withConfig({ serverLoaded: true }),
        TestFlexComponent,
        TestQueryWithFlexComponent,
      ],
      providers: [MockMatchMediaProvider],
    });
  });

  afterEach(() => {
    mediaController.clearAll();
  });

  describe('with static features', () => {
    afterEach(() => {
      mediaController.clearAll();
    });

    it('should add correct styles for default `fxFlex` usage', () => {
      componentWithTemplate(`<div fxFlex></div>`);
      fixture.detectChanges();

      let dom = fixture.debugElement.children[0];
      expectElementStyles(
        dom.nativeElement,
        { 'box-sizing': 'border-box' },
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

    it('should add correct styles for `fxFlex` and ngStyle with layout change', () => {
      // NOTE: the presence of ngIf on the child element is imperative for detecting issue 700
      componentWithTemplate(`
        <div fxLayout="row wrap" fxLayoutAlign="start center">
          <div fxFlex="10 1 auto" [ngStyle.lt-md]="{'width.px': 15}" *ngIf="true"></div>
        </div>
      `);
      fixture.detectChanges();
      mediaController.activate('sm', true);
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { width: '15px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '10 1 auto' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for `fxFlex` with NgForOf', () => {
      componentWithTemplate(`
        <div [fxLayout]="direction">
          <div *ngFor="let el of els" fxFlex="50"></div>
        </div>
      `);
      fixture.componentInstance.direction = 'row';
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { 'max-width': '50%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 100%' },
        styler,
        true,
        true,
      );
      fixture.componentInstance.direction = 'column';
      fixture.detectChanges();
      element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { 'max-height': '50%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 100%' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for `fxFlex` and ngStyle without layout change', () => {
      // NOTE: the presence of ngIf on the child element is imperative for detecting issue 700
      componentWithTemplate(`
        <div fxLayout="row wrap" fxLayoutAlign="start center">
          <div fxFlex="10 1 auto" [ngStyle.lt-md]="{'width.px': 15}" *ngIf="true"></div>
        </div>
      `);
      fixture.detectChanges();
      mediaController.activate('sm', true);
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { width: '15px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '10 1 auto' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for `fxFlex` with multiple layout changes and wraps', () => {
      componentWithTemplate(`
        <div [fxLayout]="direction + ' wrap'" fxLayoutAlign="start center">
          <div fxFlex="30"></div>
        </div>
      `);
      fixture.debugElement.componentInstance.direction = 'column';
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'column' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-height': '30%' },
        styler,
        true,
        true,
      );

      fixture.debugElement.componentInstance.direction = 'row';
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'row' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-width': '30%' },
        styler,
        true,
        true,
      );

      fixture.debugElement.componentInstance.direction = 'column';
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'column' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-height': '30%' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for `fxFlex` with gap in grid mode and wrap parent', () => {
      componentWithTemplate(`
        <div [fxLayout]="direction + ' wrap'" fxLayoutGap="10px grid">
          <div fxFlex="30"></div>
          <div fxFlex="30"></div>
          <div fxFlex="30"></div>
        </div>
      `);
      fixture.debugElement.componentInstance.direction = 'row';
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'row' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-width': '30%' },
        styler,
        true,
        true,
      );

      fixture.debugElement.componentInstance.direction = 'row-reverse';
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'row-reverse' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-width': '30%' },
        styler,
        true,
        true,
      );

      fixture.debugElement.componentInstance.direction = 'column';
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'column' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-height': '30%' },
        styler,
        true,
        true,
      );

      fixture.debugElement.componentInstance.direction = 'column-reverse';
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        { 'flex-direction': 'column-reverse' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'max-height': '30%' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for `fxFlex` and ngStyle with multiple layout changes', () => {
      // NOTE: the presence of ngIf on the child element is imperative for detecting 700
      componentWithTemplate(`
        <div fxLayout="row wrap" fxLayoutAlign="start center">
          <div fxFlex="10 1 auto" [ngStyle.lt-md]="{'width.px': 15}" *ngIf="true"></div>
        </div>
      `);
      mediaController.activate('sm', true);
      fixture.detectChanges();

      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { width: '15px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '10 1 auto' },
        styler,
        true,
        true,
      );

      mediaController.activate('md', true);
      fixture.detectChanges();

      expectElementStyles(
        element.nativeElement,
        { width: '15px' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        element.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { flex: '10 1 auto' },
        styler,
        true,
        true,
      );
    });

    it('should apply `fxGrow` value to flex-grow when used default `fxFlex`', () => {
      componentWithTemplate(`<div fxFlex fxGrow="10"></div>`);
      fixture.detectChanges();

      let dom = fixture.debugElement.children[0];

      expectElementStyles(
        dom.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        dom.nativeElement,
        { flex: '10 1 0%' },
        styler,
        true,
        true,
      );
    });

    it('should apply `fxShrink` value to flex-shrink when used default `fxFlex`', () => {
      componentWithTemplate(`<div fxFlex fxShrink="10"></div>`);
      fixture.detectChanges();

      let dom = fixture.debugElement.children[0];

      expectElementStyles(
        dom.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        dom.nativeElement,
        { flex: '1 10 0%' },
        styler,
        true,
        true,
      );
    });

    it('should apply both `fxGrow` and `fxShrink` when used with default fxFlex', () => {
      componentWithTemplate(`<div fxFlex fxGrow="4" fxShrink="5"></div>`);
      fixture.detectChanges();

      let dom = fixture.debugElement.children[0];
      expectElementStyles(
        dom.nativeElement,
        { 'box-sizing': 'border-box' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        dom.nativeElement,
        { flex: '4 5 0%' },
        styler,
        true,
        true,
      );
    });

    it('should add correct styles for flex-basis unitless 0 input', () => {
      componentWithTemplate(`<div fxFlex="1 1 0"></div>`);

      fixture.detectChanges();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 0%',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '*',
        },
        styler,
        true,
        false,
      );
    });

    it('should add correct styles for flex-basis 0px input', () => {
      componentWithTemplate(`<div fxFlex="1 1 0px"></div>`);

      fixture.detectChanges();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 0%',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '*',
        },
        styler,
        true,
        false,
      );
    });

    it('should add correct styles for noshrink with basis', () => {
      componentWithTemplate(`<div fxFlex="1 0 50%"></div>`);

      fixture.detectChanges();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 0 50%',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '*',
        },
        styler,
        true,
        false,
      );
    });

    it('should add correct styles for `fxFlex="2%"` usage', () => {
      componentWithTemplate(`<div fxFlex='2%'></div>`);

      fixture.detectChanges();
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '2%',
          flex: '1 1 100%',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with percentage values', () => {
      componentWithTemplate(`<div fxFlex='37%'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
          'max-width': '37%',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with pixel values', () => {
      componentWithTemplate(`<div fxFlex='37px'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 37px',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with "1 0 auto" values', () => {
      componentWithTemplate(`<div fxFlex='1 0 auto'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 0 auto',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });

    it('should work fxLayout parents', () => {
      componentWithTemplate(`
        <div fxLayout='column' class='test'>
          <div fxFlex='30px' fxFlex.gt-sm='50'  >  </div>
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
        { 'min-height': '30px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-width': '30px' },
        styler,
        true,
        false,
      );
    });

    it('should work fxLayout parents default in column mode', () => {
      componentWithTemplate(`
        <div fxLayout='column' class='test'>
          <div fxFlex>  </div>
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

      const isJsdom = navigator.userAgent.includes('jsdom');

      if (platform.BLINK) {
        expectElementStyles(
          element.nativeElement,
          {
            flex: '1 1 1e-09px',
            'box-sizing': 'border-box',
          },
          styler,
          true,
          true,
        );
      } else if (platform.FIREFOX) {
        expectElementStyles(
          element.nativeElement,
          {
            flex: '1 1 1e-9px',
            'box-sizing': 'border-box',
          },
          styler,
          true,
          true,
        );
      } else if (
        !isJsdom &&
        (platform.EDGE || (platform.WEBKIT && !platform.BLINK))
      ) {
        expectElementStyles(
          element.nativeElement,
          {
            flex: '1 1 0px',
            'box-sizing': 'border-box',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          element.nativeElement,
          {
            flex: '1 1 0.000000001px',
            'box-sizing': 'border-box',
          },
          styler,
          true,
          true,
        );
      }
    });

    it('should CSS stylesheet and not inject flex-direction on parent', () => {
      componentWithTemplate(`
        <style>
          .test { flex-direction:column; display: flex; }
        </style>
        <div class='test'>
          <div fxFlex='30px' fxFlex.gt-sm='50'></div>
        </div>
      `);

      fixture.detectChanges();
      let parent = fixture.debugElement.queryAll(By.css('.test'))[0];
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];

      // TODO(CaerusKaru): Domino is unable to detect this style
      if (!isPlatformServer(platformId)) {
        // parent flex-direction found with 'column' with child height styles
        expectElementStyles(
          parent.nativeElement,
          { 'flex-direction': 'column', display: 'flex' },
          styler,
          false,
          true,
        );
        expectElementStyles(
          element.nativeElement,
          { 'min-height': '30px' },
          styler,
          true,
          true,
        );
        expectElementStyles(
          element.nativeElement,
          { 'min-width': '30px' },
          styler,
          true,
          false,
        );
      }
    });

    it('should work with non-direct-parent fxLayouts', fakeAsync(() => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div class='test'>
            <div fxFlex='40px' fxFlex.gt-sm='50'></div>
          </div>
        </div>
      `);

      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      let parent = fixture.debugElement.queryAll(By.css('.test'))[0];

      // The parent flex-direction not found;
      // A flex-direction should have been auto-injected to the parent...
      // fallback to 'row' and set child width styles accordingly
      expectElementStyles(
        parent.nativeElement,
        { 'flex-direction': 'row' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-width': '40px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-height': '40px' },
        styler,
        true,
        false,
      );
    }));

    it('should work with styled-parent flex directions', () => {
      componentWithTemplate(`
        <div fxLayout='row'>
          <div style='flex-direction: column' class='parent'>
            <div fxFlex='60px'></div>
          </div>
        </div>
      `);
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      let parent = fixture.debugElement.queryAll(By.css('.parent'))[0];

      // parent flex-direction found with 'column'; set child with height styles
      expectElementStyles(
        element.nativeElement,
        { 'min-height': '60px' },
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

    it('should work with "1 1 auto" values', () => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlex='auto' fxFlex.gt-sm='50'  >  </div>
          <div fxFlex='auto' fxFlex.gt-sm='24.4'>  </div>
          <div fxFlex='auto' fxFlex.gt-sm='25.6'>  </div>
        </div>
      `);
      fixture.detectChanges();

      let nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expect(nodes.length).toEqual(3);
      expectElementStyles(
        nodes[1].nativeElement,
        { 'max-height': '*', 'min-height': '*' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        {
          flex: '1 1 auto',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });

    // Note: firefox is disabled due to a current bug with Firefox 57
    it('should work with calc values', () => {
      // @see http://caniuse.com/#feat=calc for IE issues with calc()
      componentWithTemplate(`<div fxFlex='calc(30vw - 10px)'></div>`);
      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'box-sizing': 'border-box',
            'flex-grow': '1',
            'flex-shrink': '1',
            'flex-basis': 'calc(-10px + 30vw)',
          },
          styler,
          true,
          true,
        );
      } else if (!(platform.FIREFOX || platform.EDGE)) {
        // needs fixing
      }
    });

    it('should work with calc without internal whitespaces', fakeAsync(() => {
      // @see http://caniuse.com/#feat=calc for IE issues with calc()
      componentWithTemplate('<div fxFlex="calc(75%-10px)"></div>');
      if (!(platform.FIREFOX || platform.EDGE)) {
        fixture.detectChanges();
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'box-sizing': 'border-box',
            'flex-grow': '1',
            'flex-shrink': '1',
            'flex-basis': 'calc(75% - 10px)', // correct version has whitespace
          },
          styler,
          true,
          true,
        );
      }
    }));

    it('should work with "auto" values', () => {
      componentWithTemplate(`<div fxFlex='auto'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 auto',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with "nogrow" values', () => {
      componentWithTemplate(`<div fxFlex='nogrow'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '0 1 auto',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with "grow" values', () => {
      componentWithTemplate(`<div fxFlex='grow'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with "initial" values', () => {
      componentWithTemplate(`<div fxFlex='initial'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '0 1 auto',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with "noshrink" values', () => {
      componentWithTemplate(`<div fxFlex='noshrink'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 0 auto',
        },
        styler,
        true,
        true,
      );
    });
    it('should work with "none" values', () => {
      componentWithTemplate(`<div fxFlex='none'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '0 0 auto',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with full-spec values', () => {
      componentWithTemplate(`<div fxFlex='1 2 0.9em'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 2 0.9em',
        },
        styler,
        true,
        true,
      );
    });
    it('should set a min-width when the shrink == 0', () => {
      componentWithTemplate(`<div fxFlex='1 0 37px'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 0 37px',
          'min-width': '37px',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });
    it('should set a min-width and max-width when the grow == 0 and shrink == 0', () => {
      componentWithTemplate(`<div fxFlex='0 0 375px'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '0 0 375px',
          'max-width': '375px',
          'min-width': '375px',
          'box-sizing': 'border-box',
        },
        styler,
        true,
        true,
      );
    });

    it('should not set max-width to 69px when fxFlex="1 0 69px"', () => {
      componentWithTemplate(`<div fxFlex='1 0 69px'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'max-width': '69px',
        },
        styler,
        true,
        false,
      );
    });

    it('should not set a max-width when the shrink == 0', () => {
      componentWithTemplate(`<div fxFlex='1 0 303px'></div>`);
      fixture.detectChanges();
      let dom = fixture.debugElement.children[0];
      expectElementStyles(
        dom.nativeElement,
        { 'max-width': '*' },
        styler,
        true,
        false,
      );
    });

    it('should not set min-width to 96px when fxFlex="0 1 96px"', () => {
      componentWithTemplate(`<div fxFlex='0 1 96px'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'min-width': '96px',
        },
        styler,
        true,
        false,
      );
    });

    it('should not set a min-width when the grow == 0', () => {
      componentWithTemplate(`<div fxFlex='0 1 313px'></div>`);
      fixture.detectChanges();
      let dom = fixture.debugElement.children[0];
      expectElementStyles(
        dom.nativeElement,
        { 'min-width': '*' },
        styler,
        true,
        false,
      );
    });

    it('should set a min-width when basis is a Px value', () => {
      componentWithTemplate(`<div fxFlex='312px'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 312px',
          'max-width': '312px',
          'min-width': '312px',
        },
        styler,
        true,
        true,
      );
    });

    it('should set a min-width and max-width when basis is a rem value', () => {
      componentWithTemplate(`<div fxFlex='12rem'></div>`);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 12rem',
          'max-width': '12rem',
          'min-width': '12rem',
        },
        styler,
        true,
        true,
      );
    });

    describe('', () => {
      it('should ignore fxLayout settings on same element', () => {
        componentWithTemplate(`
          <div fxLayout='column' fxFlex='37%'>
          </div>
        `);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'flex-direction': 'row',
            flex: '1 1 37%',
            'max-height': '37%',
          },
          styler,
          true,
          false,
        );
      });

      it('should set max-height for `fxFlex="<%val>"` with parent using fxLayout="column" ', () => {
        let template = `
          <div fxLayout='column'>
            <div fxFlex='37%'></div>
          </div>
        `;

        componentWithTemplate(template);
        fixture.detectChanges();
        expectElementStyles(
          fixture.debugElement.queryAll(By.css('[fxFlex]'))[0].nativeElement,
          {
            flex: '1 1 100%',
            'max-height': '37%',
          },
          styler,
          true,
          true,
        );
      });

      it('should set max-width for `fxFlex="<%val>"`', () => {
        componentWithTemplate(`<div fxFlex='37%'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            flex: '1 1 100%',
            'max-width': '37%',
          },
          styler,
          true,
          true,
        );
      });

      it('should set max-width for `fxFlex="2%"` usage', () => {
        componentWithTemplate(`<div fxFlex='2%'></div>`);
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            flex: '1 1 100%',
            'max-width': '2%',
          },
          styler,
          true,
          true,
        );
      });
    });
  });

  describe('with responsive features', () => {
    afterEach(() => {
      mediaController.clearAll();
    });

    it('should initialize the component with the smallest lt-xxx matching breakpoint', () => {
      componentWithTemplate(`
         <div fxFlex="25px"  fxFlex.lt-lg='50%' fxFlex.lt-sm='33%'>
         </div>
       `);

      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 25px',
          'max-width': '25px',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xl', true);
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 25px',
          'max-width': '25px',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md', true);
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
          'max-width': '50%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs', true);
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
          'max-width': '33%',
        },
        styler,
        true,
        true,
      );
    });

    it('should initialize the component with the largest gt-xxx matching breakpoint', () => {
      componentWithTemplate(`
        <div  fxFlex='auto'
              fxFlex.gt-xs='33%'
              fxFlex.gt-sm='50%' >
        </div>
      `);

      mediaController.activate('xl', true);
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
          'max-width': '50%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('sm', true);
      fixture.detectChanges();

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          flex: '1 1 100%',
          'max-width': '33%',
        },
        styler,
        true,
        true,
      );
    });

    it('should fallback properly to default flex values', () => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlex='auto' fxFlex.gt-sm='50'  >  </div>
          <div fxFlex='auto' fxFlex.gt-sm='24.4'>  </div>
          <div fxFlex='auto' fxFlex.gt-sm='25.6'>  </div>
        </div>
      `);

      mediaController.useOverlaps = true;
      mediaController.activate('sm');
      fixture.detectChanges();

      let nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expect(nodes.length).toEqual(3);
      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );

      mediaController.activate('xl');
      fixture.detectChanges();

      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 100%', 'max-height': '50%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { flex: '1 1 100%', 'max-height': '24.4%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { flex: '1 1 100%', 'max-height': '25.6%' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm');
      fixture.detectChanges();

      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expect(nodes.length).toEqual(3);
      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );

      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-height': '50%' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { 'max-height': '24.4%' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { 'max-height': '25.6%' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-height': '*' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { 'max-height': '*' },
        styler,
        true,
        false,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { 'max-height': '*' },
        styler,
        true,
        false,
      );
    });

    it('should fallback to the default layout from gt-md selectors', () => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlex='auto' fxFlex.gt-md='50'  >  </div>
          <div fxFlex='auto' fxFlex.gt-md='24.4'>  </div>
          <div fxFlex='auto' fxFlex.gt-md='25.6'>  </div>
        </div>
      `);

      mediaController.activate('md');
      fixture.detectChanges();
      let nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expect(nodes.length).toEqual(3);
      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm');
      fixture.detectChanges();
      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );

      mediaController.activate('lg', true);
      fixture.detectChanges();
      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 100%', 'max-height': '50%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[1].nativeElement,
        { flex: '1 1 100%', 'max-height': '24.4%' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        nodes[2].nativeElement,
        { flex: '1 1 100%', 'max-height': '25.6%' },
        styler,
        true,
        true,
      );
    });

    it('should fallback to the default layout from lt-md selectors', () => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlex='auto' fxFlex.lt-md='50'  >  </div>
        </div>
      `);

      mediaController.activate('md', true);
      fixture.detectChanges();
      let nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expect(nodes.length).toEqual(1);
      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm', true);
      fixture.detectChanges();
      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expectElementStyles(
        nodes[0].nativeElement,
        {
          flex: '1 1 100%',
          'max-height': '50%',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('lg', true);
      fixture.detectChanges();
      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));

      expectElementStyles(
        nodes[0].nativeElement,
        { flex: '1 1 auto' },
        styler,
        true,
        true,
      );
    });
  });

  describe('with API directive queries', () => {
    beforeEach(inject(
      [MatchMedia, StyleUtils, Platform, PLATFORM_ID],
      (
        _matchMedia: MockMatchMedia,
        _styler: StyleUtils,
        _platform: Platform,
        _platformId: Object,
      ) => {
        mediaController = _matchMedia;
        styler = _styler;
        platform = _platform;
        platformId = _platformId;
      },
    ));

    afterEach(() => {
      mediaController.clearAll();
    });

    it('should query the ViewChild `fxLayout` directive properly', () => {
      fixture = TestBed.createComponent(TestQueryWithFlexComponent);
      fixture.detectChanges();

      const layout: LayoutDirective =
        fixture.debugElement.componentInstance.layout;

      expect(layout).toBeDefined();
      expect(layout.activatedValue).toBe('');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          'flex-direction': 'row',
        },
        styler,
        true,
        true,
      );

      layout.activatedValue = 'column';
      expect(layout.activatedValue).toBe('column');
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

    it('should query the ViewChild `fxFlex` directive properly', () => {
      fixture = TestBed.createComponent(TestQueryWithFlexComponent);
      fixture.detectChanges();

      const flex: FlexDirective = fixture.debugElement.componentInstance.flex;

      // Test for percentage value assignments
      expect(flex).toBeDefined();
      expect(flex.activatedValue).toBe('50%');

      let nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expect(nodes.length).toEqual(1);
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-width': '50%' },
        styler,
        true,
        true,
      );

      // Test for raw value assignments that are converted to percentages
      flex.activatedValue = '35';
      expect(flex.activatedValue).toBe('35');

      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expect(nodes.length).toEqual(1);
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-width': '35%' },
        styler,
        true,
        true,
      );

      // Test for pixel value assignments
      flex.activatedValue = '27.5px';
      expect(flex.activatedValue).toBe('27.5px');

      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expect(nodes.length).toEqual(1);
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-width': '27.5px' },
        styler,
        true,
        true,
      );
    });

    it('should restore `fxFlex` value after breakpoint activations', () => {
      fixture = TestBed.createComponent(TestQueryWithFlexComponent);
      fixture.detectChanges();

      const flex: FlexDirective = fixture.debugElement.componentInstance.flex;

      // Test for raw value assignments that are converted to percentages
      expect(flex).toBeDefined();
      flex.activatedValue = '35';
      expect(flex.activatedValue).toBe('35');

      let nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expect(nodes.length).toEqual(1);
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-width': '35%' },
        styler,
        true,
        true,
      );

      mediaController.activate('sm');
      fixture.detectChanges();

      // Test for breakpoint value changes
      expect(flex.activatedValue).toBe('71%');
      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-width': '71%' },
        styler,
        true,
        true,
      );

      mediaController.activate('lg');
      fixture.detectChanges();

      // Confirm activatedValue was restored properly when `sm` deactivated
      expect(flex.activatedValue).toBe('35');
      nodes = fixture.debugElement.queryAll(By.css('[fxFlex]'));
      expectElementStyles(
        nodes[0].nativeElement,
        { 'max-width': '35%' },
        styler,
        true,
        true,
      );
    });
  });

  describe('with flex token enabled', () => {
    beforeEach(() => {
      // Configure testbed to prepare services
      TestBed.configureTestingModule({
        imports: [
          CommonModule,
          FlexLayoutModule.withConfig({
            addFlexToParent: true,
            serverLoaded: true,
          }),
          TestFlexComponent,
          TestQueryWithFlexComponent,
        ],
        providers: [MockMatchMediaProvider],
      });
    });

    afterEach(() => {
      mediaController.clearAll();
    });

    it('should work with non-direct-parent fxLayouts', fakeAsync(() => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div class='test'>
            <div fxFlex='40px' fxFlex.gt-sm='50'></div>
          </div>
        </div>
      `);
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      let parent = fixture.debugElement.queryAll(By.css('.test'))[0];

      // The parent flex-direction not found;
      // A flex-direction should have been auto-injected to the parent...
      // fallback to 'row' and set child width styles accordingly
      expectElementStyles(
        parent.nativeElement,
        { 'flex-direction': 'row' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-width': '40px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-height': '40px' },
        styler,
        true,
        false,
      );
    }));
  });

  describe('with prefixes disabled', () => {
    beforeEach(() => {
      // Configure testbed to prepare services
      TestBed.configureTestingModule({
        imports: [
          CommonModule,
          FlexLayoutModule.withConfig({
            disableVendorPrefixes: true,
            serverLoaded: true,
          }),
          TestFlexComponent,
          TestQueryWithFlexComponent,
        ],
        providers: [MockMatchMediaProvider],
      });
    });

    afterEach(() => {
      mediaController.clearAll();
    });

    it('should work with non-direct-parent fxLayouts', fakeAsync(() => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div class='test'>
            <div fxFlex='40px' fxFlex.gt-sm='50'></div>
          </div>
        </div>
      `);
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      let parent = fixture.debugElement.queryAll(By.css('.test'))[0];

      // The parent flex-direction not found;
      // A flex-direction should have been auto-injected to the parent...
      // fallback to 'row' and set child width styles accordingly
      // `getAttribute('style')` is `null` when no inline styles are present
      // (e.g. under server-side rendering); coerce to '' so `toContain` works.
      expect(parent.nativeElement.getAttribute('style') ?? '').not.toContain(
        '-webkit-flex-direction',
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-width': '40px' },
        styler,
        true,
        true,
      );
      expectElementStyles(
        element.nativeElement,
        { 'min-height': '40px' },
        styler,
        true,
        false,
      );
    }));
  });

  describe('with column basis zero disabled', () => {
    let styleBuilder: FlexStyleBuilder;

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
          TestQueryWithFlexComponent,
        ],
        providers: [MockMatchMediaProvider],
      });
    });

    afterEach(() => {
      mediaController.clearAll();
    });

    it('should set flex basis to auto', () => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlex></div>
        </div>
      `);
      styleBuilder = TestBed.inject(FlexStyleBuilder);

      // Reset the cache because the layout config is only set at startup
      styleBuilder.shouldCache = false;
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 auto' },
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
          TestQueryWithFlexComponent,
        ],
        providers: [
          MockMatchMediaProvider,
          {
            provide: FlexStyleBuilder,
            useClass: MockFlexStyleBuilder,
          },
        ],
      });
    });

    afterEach(() => {
      mediaController.clearAll();
    });

    it('should set flex basis to input', fakeAsync(() => {
      componentWithTemplate(`
        <div fxLayout='column'>
          <div fxFlex="25"></div>
        </div>
      `);
      fixture.detectChanges();
      let element = fixture.debugElement.queryAll(By.css('[fxFlex]'))[0];
      expectElementStyles(
        element.nativeElement,
        { flex: '1 1 30%' },
        styler,
        true,
        true,
      );
    }));
  });
});

@Injectable()
export class MockFlexStyleBuilder extends StyleBuilder {
  override shouldCache = false;

  buildStyles(_input: string) {
    return { flex: '1 1 30%' };
  }
}

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-layout',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, LayoutDirective, FlexDirective, StyleDirective],
})
class TestFlexComponent {
  direction = 'column';
  els = new Array(5);
}

@Component({
  selector: 'test-query-with-flex',
  template: `
    <div fxLayout>
      <div fxFlex="50%" fxFlex.sm="71%"></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, LayoutDirective, FlexDirective],
})
class TestQueryWithFlexComponent {
  @ViewChild(FlexDirective, { static: true })
  flex!: FlexDirective;
  @ViewChild(LayoutDirective, { static: true })
  layout!: LayoutDirective;
}
