import { Pipe, PipeTransform } from '@angular/core';

// "ComputerScience" -> "Computer Science"
@Pipe({ name: 'humanize' })
export class HumanizePipe implements PipeTransform {
  transform(value: string): string {
    return value.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
}
