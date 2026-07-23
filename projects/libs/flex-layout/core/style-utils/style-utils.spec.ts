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

import { StyleUtils } from './style-utils';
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

describe('styler', () => {
  let styler: StyleUtils;
  let fixture: ComponentFixture<any>;
  let platformId: Object;

  let componentWithTemplate = (template: string, styles?: any) => {
    fixture = overrideTestComponent(TestLayoutComponent, template, styles);

    inject(
      [StyleUtils, PLATFORM_ID],
      (_styler: StyleUtils, _platformId: Object) => {
        styler = _styler;
        platformId = _platformId;
      },
    )();
  };

  beforeEach(() => {
    // Configure testbed to prepare services
    TestBed.configureTestingModule({
      imports: [CommonModule, TestLayoutComponent],
    });
  });

  describe('testing display styles', () => {
    it('should not have a default for <div></div>', () => {
      componentWithTemplate(`
        <div></div>
      `);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'block' },
        styler,
        true,
        false,
      );
    });

    it('should find to "display" for inline style <div></div>', () => {
      componentWithTemplate(`
        <div style="display: flex;"></div>
      `);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        { display: 'flex' },
        styler,
        false,
        true,
      );
    });

    it('should find `display` from html style element', () => {
      componentWithTemplate(`
        <style>
          div.special { display: inline-block; }
        </style>
        <div class="special"></div>
      `);

      // TODO(CaerusKaru): Domino is unable to detect this style
      if (!isPlatformServer(platformId)) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'inline-block' },
          styler,
          false,
          true,
        );
      }
    });

    it('should find `display` from component styles', () => {
      componentWithTemplate(`<div class="extra"></div>`, [
        'div.extra { display:table; }',
      ]);

      // TODO(CaerusKaru): Domino is unable to detect this style
      if (!isPlatformServer(platformId)) {
        expectElementStyles(
          nativeElementFromFixture(fixture),
          { display: 'table' },
          styler,
          false,
          true,
        );
      }
    });

    it('should not throw when the target element has no style property', () => {
      // Reproduces issue #57: a detached/destroyed element can still be flushed
      // during a media (resize) update, where `element.style` is undefined.
      componentWithTemplate(`<div></div>`);

      if (!isPlatformServer(platformId)) {
        const fakeEl = { style: undefined } as unknown as HTMLElement;
        expect(() =>
          styler.applyStyleToElement(fakeEl, { display: 'flex' }),
        ).not.toThrow();
      }
    });
  });
});

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-style-utils',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule],
})
class TestLayoutComponent {}
