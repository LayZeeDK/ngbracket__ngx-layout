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
  SERVER_TOKEN,
  StyleUtils,
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
} from '@ngbracket/ngx-layout/core';

import { GridModule } from '../module';
import { GridGapDirective } from '@ngbracket/ngx-layout/grid';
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

describe('grid gap directive', () => {
  let fixture: ComponentFixture<any>;
  let styler: StyleUtils;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let shouldRun = true;
  let createTestComponent = (template: string, styles?: any) => {
    shouldRun = true;
    fixture = overrideTestComponent(TestLayoutGapComponent, template, styles);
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
      imports: [CommonModule, GridModule, TestLayoutGapComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add gap styles for a parent', () => {
      let template = `
              <div gdGap="10px">
                  <div></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '10px',
            'grid-column-gap': '10px',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'grid' },
          styler,
          true,
          true,
        );
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '10px' || gapStyle == '10px 10px';
        expect(correctGap).toBe(true);
      }
    });

    it('should add gap styles with multiple values for a parent', () => {
      let template = `
              <div gdGap="10px 15px">
                  <div></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '10px',
            'grid-column-gap': '15px',
          },
          styler,
          true,
          true,
        );
      } else if (platform.BLINK) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            gap: '10px 15px',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-gap': '10px 15px',
          },
          styler,
          true,
          true,
        );
      }
    });

    it('should add dynamic gap styles', () => {
      let template = `
              <div [gdGap]='gap'>
                  <div></div>
                  <div></div>
                  <div></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '8px',
            'grid-column-gap': '8px',
          },
          styler,
          true,
          true,
        );
      } else {
        fixture.detectChanges();
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '8px' || gapStyle == '8px 8px';
        expect(correctGap).toBe(true);
      }

      fixture.componentInstance.gap = '16px';

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '16px',
            'grid-column-gap': '16px',
          },
          styler,
          true,
          true,
        );
      } else {
        fixture.detectChanges();
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '16px' || gapStyle == '16px 16px';
        expect(correctGap).toBe(true);
      }
    });

    it('should add inline grid css style', () => {
      let template = `
              <div gdGap="10px" gdInline>
                  <div></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'inline-grid',
            'grid-row-gap': '10px',
            'grid-column-gap': '10px',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'inline-grid' },
          styler,
          true,
          true,
        );
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '10px' || gapStyle == '10px 10px';
        expect(correctGap).toBe(true);
      }
    });
  });

  describe('with responsive features', () => {
    it('should add gap styles for a parent', () => {
      let template = `
              <div gdGap="10px" gdGap.xs="16px">
                  <div></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '10px',
            'grid-column-gap': '10px',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'grid' },
          styler,
          true,
          true,
        );
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '10px' || gapStyle == '10px 10px';
        expect(correctGap).toBe(true);
      }

      mediaController.activate('xs');
      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '16px',
            'grid-column-gap': '16px',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'grid' },
          styler,
          true,
          true,
        );
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '16px' || gapStyle == '16px 16px';
        expect(correctGap).toBe(true);
      }

      mediaController.activate('md');
      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            display: 'grid',
            'grid-row-gap': '10px',
            'grid-column-gap': '10px',
          },
          styler,
          true,
          true,
        );
      } else {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'grid' },
          styler,
          true,
          true,
        );
        let gapStyle = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-gap',
        );
        let correctGap = gapStyle === '10px' || gapStyle == '10px 10px';
        expect(correctGap).toBe(true);
      }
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
  imports: [CommonModule, GridGapDirective],
})
class TestLayoutGapComponent {
  gap = '8px';
}
