/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.io/license
 */
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
  CoreModule,
  ɵMatchMedia as MatchMedia,
  ɵMockMatchMedia as MockMatchMedia,
  ɵMockMatchMediaProvider as MockMatchMediaProvider,
  StyleUtils,
} from '@ngbracket/ngx-layout/core';
import { LayoutDirective } from '@ngbracket/ngx-layout/flex';

import { StyleDirective } from './style';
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

describe('style directive', () => {
  let fixture: ComponentFixture<any>;
  let mediaController: MockMatchMedia;
  let styler: StyleUtils;
  const createTestComponent = (template: string) => {
    fixture = overrideTestComponent(TestStyleComponent, template);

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
        CoreModule,
        StyleDirective,
        LayoutDirective,
        TestStyleComponent,
      ],
      providers: [MockMatchMediaProvider],
    });
  });

  [
    {
      mq: 'xs',
      styleStr: "{'font-size': '15px'}",
      styleObj: { 'font-size': '15px' },
    },
    {
      mq: 'sm',
      styleStr: "{'font-size': '16px'}",
      styleObj: { 'font-size': '16px' },
    },
    {
      mq: 'md',
      styleStr: "{'font-size': '17px'}",
      styleObj: { 'font-size': '17px' },
    },
    {
      mq: 'lg',
      styleStr: "{'font-size': '18px'}",
      styleObj: { 'font-size': '18px' },
    },
  ].forEach((testData) => {
    it(`should apply '${testData.styleStr}' with '${testData.mq}' media query`, () => {
      createTestComponent(`
        <div [ngStyle.${testData.mq}]="${testData.styleStr}">
        </div>
    `);
      mediaController.activate(testData.mq);
      expectElementStyles(
        nativeElementFromFixture(fixture),
        testData.styleObj,
        styler,
        true,
        true,
      );
    });
  });

  it('should merge with default inline styles', () => {
    createTestComponent(`
        <div style="color: blue" [ngStyle.xs]="{'font-size.px': '15'}">
        </div>
    `);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { color: 'blue' },
      styler,
      true,
      true,
    );
    mediaController.activate('xs');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { color: 'blue', 'font-size': '15px' },
      styler,
      true,
      true,
    );
  });

  it('should support raw-string notations', () => {
    createTestComponent(`
        <div
            style="color: blue"
            ngStyle.xs="font-size: 15px; background-color: #fc2929;" >
        </div>
    `);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { color: 'blue' },
      styler,
      true,
      true,
    );
    mediaController.activate('xs');

    expectElementStyles(
      nativeElementFromFixture(fixture),
      {
        color: 'blue',
        'font-size': '15px',
      },
      styler,
      true,
      true,
    );

    // TODO(CaerusKaru): the Domino server impl. does not process colors correctly
    const backgroundColor = styler.lookupStyle(
      fixture.debugElement.children[0].nativeElement,
      'background-color',
    );
    const hasBackgroundRaw = backgroundColor === '#fc2929';
    const hasBackgroundFormat = backgroundColor === 'rgb(252, 41, 41)';
    const hasBackground = hasBackgroundFormat || hasBackgroundRaw;

    expect(hasBackground).toBe(true);
  });

  it('should allow more than one responsive breakpoint on one element', () => {
    createTestComponent(`
      <div fxLayout
        [ngStyle]="{'font-size': '10px;', 'margin-left' : '13px'}"
        [ngStyle.xs]="{'font-size': '16px'}"
        [ngStyle.md]="{'font-size': '12px'}">
      </div>
    `);

    fixture.detectChanges();

    mediaController.activate('xs');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { display: 'flex' },
      styler,
      true,
      true,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '16px' },
      styler,
      true,
      true,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '12px' },
      styler,
      true,
      false,
    );

    mediaController.activate('md');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '16px' },
      styler,
      true,
      false,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '12px' },
      styler,
      true,
      true,
    );

    mediaController.activate('lg');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '12px' },
      styler,
      true,
      false,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '16px' },
      styler,
      true,
      false,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '10px' },
      styler,
      true,
      true,
    ); // original is gone
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'margin-left': '13px' },
      styler,
      true,
      true,
    ); // portion remains
  });

  it('should work with special ngStyle px notation', () => {
    createTestComponent(`
        <div [ngStyle.xs]="{'font-size.px': 15}">
        </div>
    `);
    mediaController.activate('xs');
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'font-size': '15px' },
      styler,
      true,
      true,
    );
  });

  it('should work with bound values', () => {
    createTestComponent(`
        <div [ngStyle.xs]="{'font-size.px': fontSize}">
        </div>
    `);
    mediaController.activate('xs');
    expectElementStyles(
      nativeElementFromFixture(fixture, { fontSize: 19 }),
      { 'font-size': '19px' },
      styler,
      true,
      true,
    );
  });

  it('should work with URLs', () => {
    createTestComponent(`
        <div [ngStyle]="{'background-image': 'url(' + testUrl + ')', 'height': '300px'}">
        </div>
    `);
    fixture.detectChanges();
    const url = styler.lookupStyle(
      fixture.debugElement.children[0].nativeElement,
      'background-image',
    );
    const isUrl = url === `url("${URL}")` || url === `url(${URL})`;
    expect(isUrl).toBeTruthy();
  });

  it('should work with just ngStyle and preexisting styles', () => {
    createTestComponent(`
      <div style="background-color: red; height: 100px; width: 100px;" [ngStyle]="divStyle">
        First div
      </div>
    `);
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { 'background-color': 'red' },
      styler,
      true,
      true,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { height: '100px' },
      styler,
      true,
      true,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { width: '100px' },
      styler,
      true,
      true,
    );
    expectElementStyles(
      nativeElementFromFixture(fixture),
      { border: '2px solid green' },
      styler,
      true,
      true,
    );
  });
});

// *****************************************************************
// Template Component
// *****************************************************************

@Component({
  selector: 'test-style-api',
  template: `<span>PlaceHolder Template HTML</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CommonModule, CoreModule, StyleDirective, LayoutDirective],
})
class TestStyleComponent {
  fontSize = 0;
  testUrl = URL;
  divStyle = { border: '2px solid green' };
}

const URL =
  'https://cloud.githubusercontent.com/assets/210413/' +
  '21288118/917e3faa-c440-11e6-9b08-28aff590c7ae.png';
