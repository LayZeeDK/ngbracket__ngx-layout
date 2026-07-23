/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { Platform } from '@angular/cdk/platform';
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';

import {
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  SERVER_TOKEN,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';
import {
  GridAreaDirective,
  GridAutoDirective,
  GridModule,
} from '@ngbracket/ngx-layout/grid';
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

describe('grid auto parent directive', () => {
  let fixture: ComponentFixture<any>;
  let styler: StyleUtils;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let rowDenseGridAutoFlow: string;
  let createTestComponent = (template: string, styles?: any) => {
    fixture = overrideTestComponent(TestGridAutoComponent, template, styles);
    inject(
      [StyleUtils, MatchMedia, Platform],
      (
        _styler: StyleUtils,
        _matchMedia: MockMatchMedia,
        _platform: Platform,
      ) => {
        styler = _styler;
        mediaController = _matchMedia;
        platform = _platform;

        const isJsdom = navigator.userAgent.includes('jsdom');
        const isWebKitOnly = platform.WEBKIT && !platform.BLINK;

        rowDenseGridAutoFlow = isJsdom || isWebKitOnly ? 'row dense' : 'dense';
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, GridModule, TestGridAutoComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add auto styles for parent', () => {
      let template = `
              <div gdAuto>
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'row',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with inline grid', () => {
      let template = `
              <div gdAuto gdInline>
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'inline-grid',
          'grid-auto-flow': 'row',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with row values', () => {
      let template = `
              <div gdAuto="row">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'row',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with column values', () => {
      let template = `
              <div gdAuto="column">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'column',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with dense values', () => {
      let template = `
              <div gdAuto="dense">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'dense',
        },
        styler,
        true,
        true,
      );
    });

    it('should filter double dense values', () => {
      let template = `
              <div gdAuto="dense dense">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'dense',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with column dense values', () => {
      let template = `
              <div gdAuto="column dense">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'column dense',
        },
        styler,
        true,
        true,
      );
    });

    it('should work with row dense values', () => {
      let template = `
              <div gdAuto="row dense">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': rowDenseGridAutoFlow,
        },
        styler,
        true,
        true,
      );
    });

    it('should work with invalid direction values', () => {
      let template = `
              <div gdAuto="invalid dense">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': rowDenseGridAutoFlow,
        },
        styler,
        true,
        true,
      );
    });

    it('should work with invalid dense values', () => {
      let template = `
              <div gdAuto="column den5e">
                  <div gdArea="header"></div>
                  <div gdArea="sidebar"></div>
                  <div gdArea="footer"></div>
              </div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'column',
        },
        styler,
        true,
        true,
      );
    });

    it('should add dynamic area styles', () => {
      let template = `
            <div [gdAuto]='auto'></div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'row',
        },
        styler,
        true,
        true,
      );

      fixture.componentInstance.auto = 'column';

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'column',
        },
        styler,
        true,
        true,
      );
    });
  });

  describe('with responsive features', () => {
    it('should add row styles for a child', () => {
      let template = `
              <div gdAuto="row"
                   gdAuto.xs="column"></div>
          `;
      createTestComponent(template);

      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'row',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('xs');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'column',
        },
        styler,
        true,
        true,
      );

      mediaController.activate('md');
      expectElementStyles(
        nativeElementFromFixture(fixture),
        {
          display: 'grid',
          'grid-auto-flow': 'row',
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
  imports: [CommonModule, GridAutoDirective, GridAreaDirective],
})
class TestGridAutoComponent {
  auto = 'row';
}
