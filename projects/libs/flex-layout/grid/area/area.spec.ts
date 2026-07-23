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

import { GridModule } from '../module';
import {
  GridAreaDirective,
  GridAutoDirective,
} from '@ngbracket/ngx-layout/grid';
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

describe('grid area child directive', () => {
  let fixture: ComponentFixture<any>;
  let styler: StyleUtils;
  let mediaController: MockMatchMedia;
  let platform: Platform;
  let shouldRun = true;
  let createTestComponent = (template: string, styles?: any) => {
    shouldRun = true;
    fixture = overrideTestComponent(TestGridAreaComponent, template, styles);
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
        if (platform.EDGE) {
          shouldRun = false;
        }
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, GridModule, TestGridAreaComponent],
      providers: [
        MockMatchMediaProvider,
        { provide: SERVER_TOKEN, useValue: true },
      ],
    });
  });

  describe('with static features', () => {
    it('should add area styles for children', () => {
      let template = `
              <div gdAuto>
                  <div gdArea="heather / sophia"></div>
                  <div gdArea="grace / sarah"></div>
                  <div gdArea="sierra / becky"></div>
              </div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      fixture.detectChanges();

      let nodes = fixture.debugElement.queryAll(By.css('[gdArea]'));
      expect(nodes.length).toBe(3);
      if (false) {
        expectElementStyles(
          nodes[1].nativeElement,
          {
            'grid-row-start': 'grace',
            'grid-row-end': 'grace',
            'grid-column-start': 'sarah',
            'grid-column-end': 'sarah',
          },
          styler,
          true,
          true,
        );
      } else {
        let areaStyles = styler.lookupStyle(
          nodes[1].nativeElement,
          'grid-area',
        );
        let correctArea =
          areaStyles === 'grace / sarah' ||
          areaStyles === 'grace / sarah / grace / sarah';
        expect(correctArea).toBe(true);
      }
    });

    it('should add dynamic area styles', () => {
      let template = `
            <div [gdArea]='area'></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'grid-row-start': 'sidebar',
            'grid-row-end': 'sidebar',
            'grid-column-start': 'sidebar',
            'grid-column-end': 'sidebar',
          },
          styler,
          true,
          true,
        );
      } else {
        fixture.detectChanges();
        let areaStyles = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-area',
        );
        let correctArea =
          areaStyles === 'sidebar' ||
          areaStyles === 'sidebar / sidebar / sidebar / sidebar';
        expect(correctArea).toBe(true);
      }

      fixture.componentInstance.area = 'header';

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'grid-row-start': 'header',
            'grid-row-end': 'header',
            'grid-column-start': 'header',
            'grid-column-end': 'header',
          },
          styler,
          true,
          true,
        );
      } else {
        fixture.detectChanges();
        let areaStyles = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-area',
        );
        let correctArea =
          areaStyles === 'header' ||
          areaStyles === 'header / header / header / header';
        expect(correctArea).toBe(true);
      }
    });
  });

  describe('with responsive features', () => {
    it('should add row styles for a child', () => {
      let template = `
              <div gdArea="sidebar" gdArea.xs="footer"></div>
          `;
      createTestComponent(template);

      if (!shouldRun) {
        return;
      }

      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'grid-row-start': 'sidebar',
            'grid-row-end': 'sidebar',
            'grid-column-start': 'sidebar',
            'grid-column-end': 'sidebar',
          },
          styler,
          true,
          true,
        );
      } else {
        fixture.detectChanges();
        let areaStyles = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-area',
        );
        let correctArea =
          areaStyles === 'sidebar' ||
          areaStyles === 'sidebar / sidebar / sidebar / sidebar';
        expect(correctArea).toBe(true);
      }

      mediaController.activate('xs');
      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'grid-row-start': 'footer',
            'grid-row-end': 'footer',
            'grid-column-start': 'footer',
            'grid-column-end': 'footer',
          },
          styler,
          true,
          true,
        );
      } else {
        let areaStyles = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-area',
        );
        let correctArea =
          areaStyles === 'footer' ||
          areaStyles === 'footer / footer / footer / footer';
        expect(correctArea).toBe(true);
      }

      mediaController.activate('md');
      if (false) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          {
            'grid-row-start': 'sidebar',
            'grid-row-end': 'sidebar',
            'grid-column-start': 'sidebar',
            'grid-column-end': 'sidebar',
          },
          styler,
          true,
          true,
        );
      } else {
        let areaStyles = styler.lookupStyle(
          fixture.debugElement.children[0].nativeElement,
          'grid-area',
        );
        let correctArea =
          areaStyles === 'sidebar' ||
          areaStyles === 'sidebar / sidebar / sidebar / sidebar';
        expect(correctArea).toBe(true);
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
  imports: [CommonModule, GridAreaDirective, GridAutoDirective],
})
class TestGridAreaComponent {
  area = 'sidebar';
}
