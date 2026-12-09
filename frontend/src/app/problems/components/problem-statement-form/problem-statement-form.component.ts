import {Component, type OnInit, input, output} from '@angular/core'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'

@Component({
  selector: 'alx-problem-statement-form',
  imports: [
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule
  ],
  templateUrl: './problem-statement-form.component.html'
})
export class ProblemStatementFormComponent implements OnInit {
  readonly statement = input('')
  readonly submitLabel = input.required<string>()
  readonly submitted = output<string>()
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly form = new FormGroup({
    statement: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.pattern(/\S/),
        Validators.maxLength(this.statementLimit)
      ]
    })
  })

  ngOnInit(): void {
    this.reset(this.statement())
  }

  reset(statement = ''): void {
    this.form.reset({statement})
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }
    this.submitted.emit(this.form.controls.statement.value.trim())
  }
}
